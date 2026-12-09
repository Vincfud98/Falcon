// Gera e assina o APK Android da Falcon (Trusted Web Activity) a partir do site publicado.
// Uso: node build.js   (precisa do Android Studio instalado: usa o Java e o SDK dele)
const fs = require('fs'), path = require('path');
const { TwaManifest, TwaGenerator, Config, JdkHelper, AndroidSdkTools, GradleWrapper, ConsoleLog } = require('@bubblewrap/core');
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
  const cfg = new Config(JDK, SDK), jdk = new JdkHelper(process, cfg);
  const sdk = await AndroidSdkTools.create(process, cfg, jdk, log);
  await new GradleWrapper(process, sdk, OUT).assembleRelease();
  const crua = path.join(OUT, 'app/build/outputs/apk/release/app-release-unsigned.apk');
  const alinhada = path.join(OUT, 'alinhada.apk');
  await sdk.zipalign(crua, alinhada);
  const senha = fs.readFileSync(path.join(__dirname, 'keystore-senha.txt'), 'utf8').trim();
  const final = path.join(__dirname, 'falcon-' + VERSAO.name + '.apk');
  await sdk.apksigner(m.signingKey.path, senha, 'falcon', senha, alinhada, final);
  console.log('APK pronto:', final);
})().catch(e => { console.error('FALHOU:', e && e.stack || e); process.exit(1); });
