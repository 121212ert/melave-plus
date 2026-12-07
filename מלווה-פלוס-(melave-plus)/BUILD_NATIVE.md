# מדריך הורדה ובנייה של אפליקציית "מלווה פלוס" לטלפון (Android APK & Widget)

אפליקציית **"מלווה פלוס"** בנויה על בסיס **React + TypeScript + Capacitor**, וכוללת גם **ווידג׳ט התחלה ועצירה חי למסך הבית של אנדרואיד** (`android_widget/`).

---

## אפשרות א׳: הורדת קובץ APK אוטומטית דרך GitHub Actions (כולל הווידג׳ט, ללא התקנת Android Studio)

הפרויקט כולל תהליך בנייה אוטומטי בקובץ `.github/workflows/build-apk.yml` שמטמיע אוטומטית גם את הווידג׳ט של מסך הבית:

1. הורד/ייצא את קוד הפרויקט והעלה אותו ל-Repository חדש בחשבון ה-GitHub שלך (ל-branch בשם `main`).
2. היכנס ללשונית **Actions** בריפוזיטורי ב-GitHub.
3. התהליך **`Build Android APK`** ירוץ אוטומטית (ואפשר גם להריץ אותו ידנית בלחיצה על **Run workflow**).
4. בסיום הריצה (כ-3–5 דקות), גלול מטה אל **Artifacts** והורד את הקובץ **`melave-plus-android-apk`**.
5. חלץ את קובץ ה-`app-debug.apk` והתקן אותו בטלפון האנדרואיד.
6. **הוספת הווידג׳ט למסך הבית**: לחיצה ארוכה על אזור ריק במסך הבית באנדרואיד ← **ווידג׳טים (Widgets)** ← בחר את **"מלווה פלוס"** וגרור למסך הבית. לחיצה על **"התחל נסיעה"** מפעילה טיימר חי ישירות על הווידג׳ט, ולחיצה על **"עצור וסיים נסיעה"** שומרת את הנסיעה באפליקציה.

---

## אפשרות ב׳: בנייה מקומית מהטרמינל

### דרישות מקדימות
- **Node.js 20+**
- לאנדרואיד: **Java 21** + **Android Studio / Android SDK**
- ל-iOS: מחשב **Mac** עם **Xcode** ו-**CocoaPods**

### 1. התקנת תלויות, בניית Web וסנכרון Capacitor
```bash
npm install
npm run build
npx cap add android
npx cap sync android
```

### 2. הטמעת הווידג׳ט המקומי (לאנדרואיד)
```bash
cp -r android_widget/java/* android/app/src/main/java/
cp -r android_widget/res/* android/app/src/main/res/
```
ב-`android/app/src/main/res/values/strings.xml` הוסף:
```xml
<string name="widget_description">התחל ועצור נסיעת מלווה ישירות ממסך הבית</string>
```
וב-`android/app/src/main/AndroidManifest.xml` הוסף את הרשאת ההתראות (`POST_NOTIFICATIONS`), ה-`<intent-filter>` לסכמה `melaveplus`, ואת ה-`<receiver>` של `MelaveDriveWidgetProvider` (בדיוק כפי שמוגדר ב-`.github/workflows/build-apk.yml`).

### 3. בניית קובץ APK
```bash
cd android
./gradlew assembleDebug
```
קובץ ההתקנה יווצר בנתיב `android/app/build/outputs/apk/debug/app-debug.apk`.
