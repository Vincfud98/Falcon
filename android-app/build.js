// Gera e assina o APK Android da Falcon (Trusted Web Activity) a partir do site publicado.
// Uso: node build.js   (precisa do Android Studio instalado: usa o Java e o SDK dele)
const fs = require('fs'), path = require('path');
const { TwaManifest, TwaGenerator, ConsoleLog } = require('@bubblewrap/core');
const JDK = 'C:/Program Files/Android/Android Studio/jbr';
const SDK = 'C:/Users/Pichau/AppData/Local/Android/Sdk';
const OUT = path.join(__dirname, 'app-build');
const VERSAO = { code: 1, name: '1.0.0' };
(async () => {
  const log = new ConsoleLog('falcon');
  const m = await TwaManifest.fromWebManifest('https://falcon.grupoubique.com.br/manifest.webmanifest');
  Object.assign(m, {
    packageId: 'br.com.grupoubique.falcon',
    host: 'falcon.grupoubique.com.br',
    name: 'Falcon · Grupo Ubique',
    launcherName: 'Falcon',
    startUrl: '/?app=android',
    themeColor: m.themeColor, navigationColor: m.themeColor, backgroundColor: m.backgroundColor,
    appVersionCode: VERSAO.code, appVersionName: VERSAO.name,
    enableNotifications: true,
    fallbackType: 'customtabs',
    signingKey: { path: path.join(__dirname, 'falcon-upload.jks'), alias: 'falcon' },
  });
  const erro = m.validate(); if (erro) throw new Error(erro);
  fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT);
  await m.saveToFile(path.join(OUT, 'twa-manifest.json'));
  await new TwaGenerator().createTwaProject(OUT, m, log);
  // O SDK do Android Studio não tem a pasta tools/bin que o Bubblewrap exige: compila direto com o Gradle.
  const { execFileSync } = require('child_process');
  const env = Object.assign({}, process.env, { JAVA_HOME: JDK, ANDROID_HOME: SDK, PATH: JDK + '/bin;' + process.env.PATH });
  fs.writeFileSync(path.join(OUT, 'local.properties'), 'sdk.dir=' + SDK.replace(':', String.fromCharCode(92) + ':') + String.fromCharCode(10));
  execFileSync(path.join(OUT, 'gradlew.bat'), ['assembleRelease', '--no-daemon', '-q'], { cwd: OUT, env, stdio: 'inherit', shell: true });
  const BT = SDK + '/build-tools/36.0.0';
  const crua = path.join(OUT, 'app/build/outputs/apk/release/app-release-unsigned.apk');
  const alinhada = path.join(OUT, 'alinhada.apk');
  execFileSync(BT + '/zipalign.exe', ['-f', '-p', '4', crua, alinhada], { env, stdio: 'inherit' });
  const final = path.join(__dirname, 'falcon-' + VERSAO.name + '.apk');
  execFileSync('"' + BT + '/apksigner.bat"', ['sign', '--ks', m.signingKey.path, '--ks-key-alias', 'falcon', '--ks-pass', 'file:' + path.join(__dirname, 'keystore-senha.txt'), '--out', final, alinhada], { env, stdio: 'inherit', shell: true });
  console.log('APK pronto:', final);
})().catch(e => { console.error('FALHOU:', e && e.stack || e); process.exit(1); });
