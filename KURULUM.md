# ModelKöprü Studio 1.3.0 — Kurulum ve Doğrulama

## 1. Web/PWA

`www/` klasörünü HTTPS destekleyen bir statik sunucuya yayınlayın. Android Chrome'da siteyi açıp **Uygulamayı yükle** seçeneğini kullanın. Sohbet, sağlayıcılar, Patron, Ajan Odası, kota, skill ve yedekleme mevcut istemci depolamasını kullanmaya devam eder.

## 2. Yerel kodlama çalışma alanı (masaüstü)

Bu özellik masaüstü bilgisayarda çalışan Node.js 22+ gerektirir. ModelKöprü'nün web uygulamasını aynı bilgisayarda `http://localhost` üzerinden açın. Terminalde:

```bash
npm install
node bridge-server.mjs "/tam/yol/proje-klasoru"
```

Köprü yalnızca `127.0.0.1:8787` adresine bağlanır. Terminalde yazan gizli anahtarı `Kodlama > Köprü anahtarı` alanına girin. Anahtar varsayılan olarak kullanıcı ev dizinindeki `.modelkopru-bridge-token` dosyasında tutulur; dosya izinleri `0600` olarak ayarlanır. Terminali açık tutun.

Proje klasörü köprü başlatılırken argümanla seçilir. Yol mevcut değilse köprü klasörü oluşturur. Başka bir projeyi açmak için köprüyü o klasörün yoluyla yeniden başlatın. Köprü proje kökü dışındaki yollara, sembolik bağlantılara, `.git`, `node_modules`, `.env*` ve geçmiş klasörüne erişimi reddeder.

### Kodlama panelinin gerçek sınırları

- Dosya ağacı, dosya okuma, metin arama ve tek dosya editörü çalışır.
- Yazma/silme önce bekleyen öneri ve diff oluşturur; yalnızca kullanıcı onayından sonra diske uygulanır.
- Uygulanan işlem için yedek tutulur ve son işlem geri alınabilir.
- Komutlar serbest terminal değildir. Yalnızca `git status`, `git diff --stat` ve `package.json` içinde mevcutsa `npm run check/test/build/lint` çalıştırılabilir. Her çalıştırma ayrıca onay ister ve 60 saniye zaman aşımına tabidir.
- Proje `package.json` içindeki izinli script'ler de kod çalıştırabilir. Onaylamadan önce script içeriğini inceleyin.
- Kodlama ajanı OpenAI-uyumlu sağlayıcılarda gerçek tool calling kullanır: önce plan üretir, kullanıcı planı onaylar, sonra dosya listeleme/okuma/arama, çoklu dosya önerisi, klasör oluşturma, git status/diff ve izinli npm test/build komutlarını araçlarla yürütür. Her yazma/silme/klasör oluşturma/komut adımında kullanıcı onayı gerekir. Model yanıtı 90 saniye, ajan döngüsü 12 tur ve görev başına yazma/silme önerisi 10 işlemle sınırlıdır. 429/5xx durumlarında sonraki uygun OpenAI-uyumlu kanala geçiş denenir. Gemini ve Anthropic kanalları bu ajan tool-call adaptöründe henüz desteklenmez; normal sohbet desteği korunur. Bu sistem Codex/Claude Code ile eşdeğer bir OS sandbox değildir.

### Android sınırı

Android uygulamasında `127.0.0.1`, bilgisayarınızı değil Android cihazını gösterir. Bu nedenle telefon APK'sı masaüstündeki proje klasörüne veya bilgisayar terminaline doğrudan erişemez. Yerel kodlama köprüsü masaüstü tarayıcıda kullanılmalıdır. Uzaktan köprü/kimlik doğrulamalı sunucu mimarisi bu teslimatta kurulmamıştır.

## 3. Android debug APK — GitHub Actions

Bu depo GitHub'a yüklendikten sonra **Actions → Build ModelKopru Android APK → Run workflow** seçin. İş akışı Node.js 22, Java 17 ve Android SDK kurar; sözdizimi ve köprü testlerini çalıştırır, Capacitor Android platformunu üretir ve `assembleDebug` ile APK derler. Başarılı çalıştırmanın **Artifacts** bölümünde `modelkopru-debug-apk` bulunur.

Debug APK imzalı mağaza sürümü değildir. Bu teslimat ortamında Android SDK/Gradle bulunmadığı ve GitHub deposuna push/Actions çalıştırma yetkisi olmadığı için APK yerel olarak derlenmiş veya cihaza kurulup açılmış değildir. Workflow dosyası gerçek derleme adımlarını içerir; çalıştırma sonucu olmadan APK hazır kabul edilmemelidir.

Yerel Android derlemesi için Android Studio, Android SDK, Java 17 ve Node.js 22 gerekir:

```bash
npm install
npm run check
npm test
npx cap add android
npx cap sync android
cd android
./gradlew assembleDebug
```

## 4. REA entegrasyonu

REA bir Android SDK değildir. Yerel MCP sunucusu ve CLI/analiz iş akışı sunar; Codex, Claude Code, Cursor ve diğer desteklenen ajanlara bağlanabilir. ModelKöprü APK'sına gömülmemiştir. Geliştirici bilgisayarında, hedef projeden ayrı güvenilir bir terminalde:

```bash
npx rea-agents@latest setup
```

Kurulumun gösterdiği MCP kayıtlarını ve izinleri gözden geçirip onaylayın; ardından kodlama ajanını yeniden başlatın. Ayrıntılar: https://github.com/morluto/rea/blob/main/docs/getting-started/installation.md

## 5. API anahtarı güvenliği

Mevcut çoklu sağlayıcı sistemi korunmuştur; ancak mevcut web istemcisi API anahtarlarını IndexedDB/localStorage içinde saklar. Bu, sunucu tarafı secret vault değildir. Cihazdaki diğer uygulamalar, zararlı tarayıcı eklentileri veya XSS riski anahtarı açığa çıkarabilir. Üretim dağıtımında sunucu tarafı şifreli secret store, kullanıcı kimlik doğrulaması, erişim denetimi, oran sınırlama ve anahtar rotasyonu gerekir. Bu sürümde bu sunucu kasası kurulmuş gibi değerlendirilmemelidir.

## 6. Kontroller

```bash
npm run check
npm test
```

`npm test`, köprü için geçici proje klasörü oluşturur ve kimlik doğrulama, proje dışına çıkış engeli, onay olmadan yazmama, diff, kabul, klasör oluşturma ve geri alma akışını doğrular. Canlı model API tool-call akışı gerçek API anahtarı gerektirdiği için uçtan uca test edilmemiştir.
