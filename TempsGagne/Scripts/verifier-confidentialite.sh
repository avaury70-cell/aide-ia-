#!/usr/bin/env bash
# Vérifie les règles absolues de Temps Gagné dans le code et la configuration.
# Échoue (code 1) si une règle est enfreinte. Lancé par la CI à chaque envoi.
set -euo pipefail
cd "$(dirname "$0")/.."

echec=0
signaler() { echo "❌ $1"; echec=1; }

fichiers_config=$(find . -name "*.plist" -o -name "*.entitlements" -o -name "project.yml" | grep -v "/.build/" | grep -v "/DerivedData/")
code=$(find . -name "*.swift" | grep -v "/.build/" | grep -v "/DerivedData/")

# 1. Ni caméra, ni photothèque, ni micro, ni reconnaissance vocale.
for cle in NSCameraUsageDescription NSPhotoLibraryUsageDescription NSPhotoLibraryAddUsageDescription \
           NSMicrophoneUsageDescription NSSpeechRecognitionUsageDescription; do
  if grep -l "$cle" $fichiers_config >/dev/null 2>&1; then signaler "Clé interdite : $cle"; fi
done
for module in AVFoundation Photos PhotosUI Speech VisionKit; do
  if grep -lE "^\s*import\s+$module\b" $code >/dev/null 2>&1; then
    # AVFoundation sera autorisé uniquement pour la synthèse vocale de la dictée (AVSpeechSynthesizer),
    # dans un seul fichier dédié.
    trouves=$(grep -lE "^\s*import\s+$module\b" $code | grep -v "SyntheseDictee.swift" || true)
    [ -n "$trouves" ] && signaler "Module interdit ($module) dans : $trouves"
  fi
done
if grep -nE "AVAudioRecorder|AVCaptureSession|SFSpeechRecognizer|UIImagePickerController|PHPickerViewController" $code >/dev/null 2>&1; then
  signaler "Appel d'API caméra, micro, photo ou reconnaissance vocale trouvé"
fi

# 2. Pas de publicité, de traceur ni de SDK d'analyse tiers.
if grep -nEi "firebase|crashlytics|amplitude|mixpanel|segment|appsflyer|adjust|admob|googlemobileads|facebook|sentry|AppTrackingTransparency|ASIdentifierManager" \
     $code Packages/TempsGagneKit/Package.swift project.yml >/dev/null 2>&1; then
  signaler "SDK d'analyse, de publicité ou de suivi trouvé"
fi
if grep -q "NSUserTrackingUsageDescription" $fichiers_config 2>/dev/null; then signaler "Demande de suivi (ATT) trouvée"; fi

if [ "$echec" -eq 0 ]; then echo "✅ Règles de confidentialité respectées"; fi
exit "$echec"
