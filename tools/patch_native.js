// Ajustes que las plantillas de Capacitor no traen de serie y que hacen falta para C2 HELL.
// Las carpetas android/ e ios/ NO se versionan (se regeneran con `npm run native:add:*`), así que este script es idempotente
// y se ejecuta tras `cap add` y tras cada `cap sync` (npm run sync).
//   Android: sin bloqueo de orientación (Google lo exige en pantallas grandes; el juego centra su columna vertical y avisa al girar), permiso de vibración,
//            pantalla completa inmersiva con las APIs actuales de WindowInsets (sin el plugin StatusBar, que usa APIs obsoletas desde Android 15).
//   iOS:     solo vertical (iPhone y iPad), sin barra de estado, sin pregunta de cifrado en App Store Connect.
const fs = require('fs'), path = require('path'), ver = require('./version');
const root = path.join(__dirname, '..'), only = process.argv[2];
const rd = f => fs.readFileSync(f, 'utf8'), wr = (f, s) => fs.writeFileSync(f, s);
let touched = 0;

function android() {
  const man = path.join(root, 'android/app/src/main/AndroidManifest.xml');
  if (!fs.existsSync(man)) return;
  let s = rd(man);
  // Sin restricciones de orientación ni de tamaño (aviso de Play para pantallas grandes / Android 16): se quita el bloqueo y se permite redimensionar.
  s = s.replace(/\s*android:screenOrientation="[^"]*"/g, '');
  if (!/android:resizeableActivity=/.test(s)) s = s.replace(/<activity\b/, '<activity\n            android:resizeableActivity="true"');
  if (!/android.permission.VIBRATE/.test(s)) s = s.replace(/<\/manifest>/, '    <uses-permission android:name="android.permission.VIBRATE" />\n</manifest>');
  wr(man, s); touched++;
  // pantalla completa inmersiva y cutout (notch) permitido
  const styles = path.join(root, 'android/app/src/main/res/values/styles.xml');
  if (fs.existsSync(styles)) {
    let t = rd(styles);
    if (!/windowLayoutInDisplayCutoutMode/.test(t)) t = t.replace(/(<style name="AppTheme\.NoActionBar"[^>]*>)/, '$1\n        <item name="android:windowLayoutInDisplayCutoutMode">shortEdges</item>');
    wr(styles, t);
  }
  // Vista de extremo a extremo (obligatoria con targetSdk 35+) con APIs no obsoletas: la app dibuja bajo las barras del sistema y las oculta (deslizar las muestra).
  const jd = path.join(root, 'android/app/src/main/java');
  const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
  const main = fs.existsSync(jd) && walk(jd).find(f => /MainActivity\.(java|kt)$/.test(f));
  if (main && main.endsWith('.java')) {
    let j = rd(main);
    if (!/C2_EDGE_TO_EDGE/.test(j)) {
      j = j.replace(/(import [^\n]*BridgeActivity;)/, '$1\nimport android.os.Bundle;\nimport androidx.core.view.WindowCompat;\nimport androidx.core.view.WindowInsetsCompat;\nimport androidx.core.view.WindowInsetsControllerCompat;');
      const body = `
    // C2_EDGE_TO_EDGE: pantalla completa inmersiva con WindowInsetsController (sin APIs obsoletas de Android 15)
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        hideBars();
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) hideBars();
    }

    private void hideBars() {
        WindowInsetsControllerCompat c = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        c.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        c.hide(WindowInsetsCompat.Type.systemBars());
    }
`;
      if (/extends BridgeActivity\s*\{\s*\}/.test(j)) j = j.replace(/(extends BridgeActivity\s*\{)\s*\}/, '$1' + body + '}');
      else j = j.replace(/(extends BridgeActivity\s*\{)/, '$1' + body);
      wr(main, j);
    }
  } else if (main) console.log('AVISO: MainActivity es Kotlin; añade a mano la ocultación de barras con WindowInsetsController (ver README_DELIVERY.md).');
  // versión (lee version.json sin subirlo: el número lo sube build_www.js)
  const V = ver.read(), gr = path.join(root, 'android/app/build.gradle');
  if (fs.existsSync(gr)) {
    let g = rd(gr);
    g = g.replace(/versionCode\s+\d+/, 'versionCode ' + V.build).replace(/versionName\s+"[^"]*"/, 'versionName "' + ver.name(V) + '"');
    wr(gr, g);
  }
  console.log('android/ parcheado: sin bloqueo de orientación, extremo a extremo, VIBRATE, cutout, versión ' + ver.name(V) + ' (' + V.build + ')');
}

function ios() {
  const plist = path.join(root, 'ios/App/App/Info.plist');
  if (!fs.existsSync(plist)) return;
  let s = rd(plist);
  const arr = '<array>\n\t\t<string>UIInterfaceOrientationPortrait</string>\n\t</array>';
  s = s.replace(/(<key>UISupportedInterfaceOrientations<\/key>\s*)<array>[\s\S]*?<\/array>/, '$1' + arr);
  s = s.replace(/(<key>UISupportedInterfaceOrientations~ipad<\/key>\s*)<array>[\s\S]*?<\/array>/, '$1' + arr);
  const add = (key, val) => { if (!s.includes('<key>' + key + '</key>')) s = s.replace(/<\/dict>\s*<\/plist>/, '\t<key>' + key + '</key>\n\t' + val + '\n</dict>\n</plist>'); };
  add('UIStatusBarHidden', '<true/>'); add('UIViewControllerBasedStatusBarAppearance', '<false/>'); add('ITSAppUsesNonExemptEncryption', '<false/>'); add('UIRequiresFullScreen', '<true/>');
  wr(plist, s); touched++;
  const V = ver.read(), pbx = path.join(root, 'ios/App/App.xcodeproj/project.pbxproj');
  if (fs.existsSync(pbx)) wr(pbx, rd(pbx).replace(/MARKETING_VERSION = [^;]*;/g, 'MARKETING_VERSION = ' + ver.name(V) + ';').replace(/CURRENT_PROJECT_VERSION = [^;]*;/g, 'CURRENT_PROJECT_VERSION = ' + V.build + ';'));
  console.log('ios/ parcheado (versión ' + ver.name(V) + ' build ' + V.build + '): solo vertical, sin barra de estado, ITSAppUsesNonExemptEncryption=false');
}

if (!only || only === 'android') android();
if (!only || only === 'ios') ios();
if (!touched) console.log('No hay carpetas nativas todavía: ejecuta `npm run native:add:android` / `native:add:ios`.');
