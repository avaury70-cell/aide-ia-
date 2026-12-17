-- Temps Gagné : base de données de la liaison parent ↔ enfant.
-- À coller une seule fois dans Supabase › SQL Editor › New query, puis « Run ».
-- On peut le relancer sans risque : il ne supprime aucune donnée.
--
-- Principe : personne ne lit ni n'écrit directement dans les tables (sécurité au niveau des lignes
-- activée, aucune règle d'accès). Tout passe par les fonctions ci-dessous, qui vérifient qui appelle.
-- Chaque iPhone a un compte anonyme (aucun e-mail, aucun nom).

create table if not exists familles (
  id uuid primary key default gen_random_uuid(),
  cree_le timestamptz not null default now()
);

create table if not exists enfants (
  id uuid primary key default gen_random_uuid(),
  famille_id uuid not null references familles(id) on delete cascade,
  prenom text not null,
  age int not null,
  tranche text not null,
  etat jsonb not null default '{}'::jsonb,
  reglages jsonb not null default '{}'::jsonb,
  version int not null default 1,
  vu_le timestamptz not null default now(),
  cree_le timestamptz not null default now()
);

create table if not exists membres (
  id bigserial primary key,
  famille_id uuid not null references familles(id) on delete cascade,
  user_id uuid not null,
  role text not null check (role in ('parent', 'enfant')),
  enfant_id uuid references enfants(id) on delete cascade,
  cree_le timestamptz not null default now()
);
create unique index if not exists membres_un_parent on membres (user_id, famille_id) where role = 'parent';
create unique index if not exists membres_un_enfant on membres (user_id) where role = 'enfant';

create table if not exists codes (
  code text primary key,
  famille_id uuid not null references familles(id) on delete cascade,
  pour text not null check (pour in ('parent', 'enfant')),
  expire_le timestamptz not null
);

create table if not exists commandes (
  id bigserial primary key,
  enfant_id uuid not null references enfants(id) on delete cascade,
  genre text not null,
  valeur jsonb not null default '{}'::jsonb,
  cree_le timestamptz not null default now()
);

create table if not exists essais (
  user_id uuid not null,
  quand timestamptz not null default now()
);

alter table familles enable row level security;
alter table enfants enable row level security;
alter table membres enable row level security;
alter table codes enable row level security;
alter table commandes enable row level security;
alter table essais enable row level security;

-- ─── Outils internes ─────────────────────────────────────────────────────────

create or replace function _ma_famille() returns uuid
language sql stable security definer set search_path = public as $$
  select famille_id from membres where user_id = auth.uid() and role = 'parent' order by id limit 1;
$$;

create or replace function _mon_enfant() returns uuid
language sql stable security definer set search_path = public as $$
  select enfant_id from membres where user_id = auth.uid() and role = 'enfant' limit 1;
$$;

create or replace function _verifier_enfant(p_enfant uuid) returns void
language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'non_connecte'; end if;
  if not exists (
    select 1 from enfants e join membres m on m.famille_id = e.famille_id
    where e.id = p_enfant and m.user_id = auth.uid() and m.role = 'parent'
  ) then
    raise exception 'pas_de_famille';
  end if;
end;
$$;

create or replace function _nouveau_code(p_famille uuid, p_pour text) returns text
language plpgsql security definer set search_path = public as $$
declare c text;
begin
  delete from codes where expire_le < now();
  loop
    c := lpad((floor(random() * 1000000))::int::text, 6, '0');
    exit when not exists (select 1 from codes where code = c);
  end loop;
  insert into codes (code, famille_id, pour, expire_le) values (c, p_famille, p_pour, now() + interval '15 minutes');
  return c;
end;
$$;

-- Pas plus de 10 codes faux par heure et par iPhone.
create or replace function _noter_essai() returns void
language plpgsql security definer set search_path = public as $$
begin
  delete from essais where quand < now() - interval '1 hour';
  if (select count(*) from essais where user_id = auth.uid()) >= 10 then raise exception 'trop_essais'; end if;
  insert into essais (user_id) values (auth.uid());
end;
$$;

-- ─── iPhone du parent ────────────────────────────────────────────────────────

-- Crée la famille du parent (ou renvoie celle qu'il a déjà).
create or replace function creer_famille() returns uuid
language plpgsql security definer set search_path = public as $$
declare f uuid;
begin
  if auth.uid() is null then raise exception 'non_connecte'; end if;
  f := _ma_famille();
  if f is null then
    insert into familles default values returning id into f;
    insert into membres (famille_id, user_id, role) values (f, auth.uid(), 'parent');
  end if;
  return f;
end;
$$;

-- Code à 6 chiffres, valable 15 minutes, pour relier l'iPhone d'un enfant ou d'un autre parent.
create or replace function nouveau_code(p_pour text) returns text
language plpgsql security definer set search_path = public as $$
declare f uuid;
begin
  f := _ma_famille();
  if f is null then raise exception 'pas_de_famille'; end if;
  if p_pour not in ('parent', 'enfant') then raise exception 'pour_invalide'; end if;
  return _nouveau_code(f, p_pour);
end;
$$;

-- Un deuxième parent rejoint la famille avec un code « parent ».
drop function if exists rejoindre_comme_parent(text);
-- Un code faux renvoie { erreur } sans annuler l'essai noté (sinon le compteur d'essais ne servirait à rien).
create or replace function rejoindre_comme_parent(p_code text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare f uuid;
begin
  if auth.uid() is null then raise exception 'non_connecte'; end if;
  perform _noter_essai();
  delete from codes where code = p_code and pour = 'parent' and expire_le > now() returning famille_id into f;
  if f is null then return jsonb_build_object('erreur', 'code_invalide'); end if;
  insert into membres (famille_id, user_id, role) values (f, auth.uid(), 'parent') on conflict do nothing;
  return jsonb_build_object('famille', f);
end;
$$;

-- Les enfants de la famille, avec leur état, leurs réglages et les commandes pas encore faites.
create or replace function liste_enfants() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare f uuid;
begin
  f := _ma_famille();
  if f is null then raise exception 'pas_de_famille'; end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', e.id, 'prenom', e.prenom, 'age', e.age, 'tranche', e.tranche,
      'etat', e.etat, 'reglages', e.reglages, 'version', e.version,
      'vu_le', floor(extract(epoch from e.vu_le) * 1000),
      'commandes', coalesce((
        select jsonb_agg(jsonb_build_object('id', c.id, 'genre', c.genre, 'valeur', c.valeur) order by c.id)
        from commandes c where c.enfant_id = e.id
      ), '[]'::jsonb)
    ) order by e.cree_le)
    from enfants e where e.famille_id = f
  ), '[]'::jsonb);
end;
$$;

-- Le parent change les réglages : ils remplacent ceux de l'enfant (version + 1).
create or replace function maj_reglages(p_enfant uuid, p_reglages jsonb) returns int
language plpgsql security definer set search_path = public as $$
declare v int;
begin
  perform _verifier_enfant(p_enfant);
  update enfants set reglages = p_reglages, version = version + 1 where id = p_enfant returning version into v;
  return v;
end;
$$;

-- Le parent envoie une commande (donner du temps, valider une tâche…).
create or replace function ajouter_commande(p_enfant uuid, p_genre text, p_valeur jsonb) returns bigint
language plpgsql security definer set search_path = public as $$
declare i bigint;
begin
  perform _verifier_enfant(p_enfant);
  if p_genre not in ('donner', 'retirer', 'arreter', 'validerTache', 'refuserTache', 'ajouterTache', 'supprimerTache', 'minutesTache') then
    raise exception 'commande_invalide';
  end if;
  if (select count(*) from commandes where enfant_id = p_enfant) >= 50 then raise exception 'trop_de_commandes'; end if;
  insert into commandes (enfant_id, genre, valeur) values (p_enfant, p_genre, coalesce(p_valeur, '{}'::jsonb)) returning id into i;
  return i;
end;
$$;

-- Le parent retire un enfant de la famille : son iPhone n'est plus relié, ses données sont effacées.
create or replace function supprimer_enfant(p_enfant uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform _verifier_enfant(p_enfant);
  delete from enfants where id = p_enfant;
end;
$$;

-- ─── iPhone de l'enfant ──────────────────────────────────────────────────────

-- L'iPhone de l'enfant rejoint la famille avec un code « enfant ».
create or replace function rejoindre_famille(p_code text, p_prenom text, p_age int, p_tranche text, p_etat jsonb, p_reglages jsonb)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare f uuid; e uuid;
begin
  if auth.uid() is null then raise exception 'non_connecte'; end if;
  perform _noter_essai();
  delete from codes where code = p_code and pour = 'enfant' and expire_le > now() returning famille_id into f;
  if f is null then return jsonb_build_object('erreur', 'code_invalide'); end if;
  -- Un iPhone d'enfant n'appartient qu'à une famille : l'ancienne liaison est remplacée.
  delete from enfants where id in (select enfant_id from membres where user_id = auth.uid() and role = 'enfant');
  insert into enfants (famille_id, prenom, age, tranche, etat, reglages)
  values (f, left(p_prenom, 20), p_age, p_tranche, coalesce(p_etat, '{}'::jsonb), coalesce(p_reglages, '{}'::jsonb))
  returning id into e;
  insert into membres (famille_id, user_id, role, enfant_id) values (f, auth.uid(), 'enfant', e);
  return jsonb_build_object('enfant', e, 'famille', f, 'version', 1);
end;
$$;

-- Toutes les 15 secondes : l'iPhone de l'enfant envoie son état, efface les commandes faites,
-- propose ses réglages (gardés seulement si personne ne les a changés entre-temps) et reçoit
-- les réglages et commandes du parent. Tout se fait d'un coup.
create or replace function synchro_enfant(p_etat jsonb, p_faites bigint[], p_reglages jsonb, p_version_base int)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare e uuid; r record;
begin
  e := _mon_enfant();
  if e is null then raise exception 'pas_relie'; end if;
  delete from commandes where enfant_id = e and id = any(coalesce(p_faites, '{}'));
  update enfants set
    etat = p_etat,
    prenom = coalesce(left(p_etat->>'prenom', 20), prenom),
    age = coalesce((p_etat->>'age')::int, age),
    tranche = coalesce(p_etat->>'tranche', tranche),
    vu_le = now()
  where id = e;
  if p_reglages is not null then
    update enfants set reglages = p_reglages, version = version + 1 where id = e and version = p_version_base;
  end if;
  select reglages, version into r from enfants where id = e;
  return jsonb_build_object(
    'reglages', r.reglages,
    'version', r.version,
    'commandes', coalesce((
      select jsonb_agg(jsonb_build_object('id', c.id, 'genre', c.genre, 'valeur', c.valeur) order by c.id)
      from commandes c where c.enfant_id = e
    ), '[]'::jsonb)
  );
end;
$$;

-- L'iPhone de l'enfant se délie lui-même (Réglages › Liaison, avec le code parent).
create or replace function quitter_famille() returns void
language plpgsql security definer set search_path = public as $$
begin
  delete from enfants where id = _mon_enfant();
end;
$$;

-- ─── Droits : seules ces fonctions sont accessibles, et seulement aux iPhones connectés ───

revoke all on all tables in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon;
grant execute on function creer_famille(), nouveau_code(text), rejoindre_comme_parent(text), liste_enfants(),
  maj_reglages(uuid, jsonb), ajouter_commande(uuid, text, jsonb), supprimer_enfant(uuid),
  rejoindre_famille(text, text, int, text, jsonb, jsonb), synchro_enfant(jsonb, bigint[], jsonb, int), quitter_famille()
  to authenticated;
revoke execute on function _ma_famille(), _mon_enfant(), _verifier_enfant(uuid), _nouveau_code(uuid, text), _noter_essai()
  from authenticated;
