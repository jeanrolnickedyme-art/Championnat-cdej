# Championnat de Foot du CDEJ HA0917 (FOOTBALL CHAMPIONSHIP MANAGER)
Application installable, sans compte, sans serveur. Toutes les données sont enregistrées sur le téléphone et fonctionnent sans Internet.

## 1. Lancer et tester
    npm install
    npm run dev                # http://localhost:3000

## 2. Créer le projet Android (une seule fois)
Prérequis : Node 18+, Android Studio (avec SDK Android), JDK 17.
    npm run build
    npx cap add android
Ouvrir `android/app/src/main/AndroidManifest.xml` et ajouter, avant la balise <application> :
    <uses-permission android:name="android.permission.CAMERA" />
(nécessaire pour prendre une photo de logo ou de joueur)

## 3. Produire l'APK (installation directe)
    npm run cap:sync
    npm run cap:open
Dans Android Studio : Build > Build Bundle(s) / APK(s) > Build APK(s). Le fichier est dans
`android/app/build/outputs/apk/debug/app-debug.apk`. Copiez-le sur le téléphone, ouvrez-le et autorisez « sources inconnues ».
Pour un APK de production signé : Build > Generate Signed Bundle / APK > APK.

## 4. Produire l'AAB (Google Play)
Build > Generate Signed Bundle / APK > Android App Bundle. Créez une clé (keystore) et GARDEZ-LA : elle sert à toutes les mises à jour.

## 5. Mettre à jour l'application
Modifiez le code, puis dans `android/app/build.gradle` augmentez `versionCode` (1, 2, 3…) et `versionName`. Refaites `npm run cap:sync` et générez l'APK ou l'AAB avec la même clé. Installer le nouvel APK par-dessus conserve les données.

## 6. Publier sur Google Play
Créez un compte Google Play Console (paiement unique de 25 $), créez l'application, envoyez l'AAB signé, remplissez la fiche (description, captures d'écran, politique de confidentialité) puis lancez les tests et la publication.

## Installation en PWA
Après publication du dossier `out/` sur un hébergement HTTPS (Vercel, Netlify), ouvrez le site dans Chrome Android > menu > « Installer l'application ».
