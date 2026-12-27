# ModelKöprü Studio — 1.3.0 değişiklik ve kalan işler

## Korunan mevcut modüller
Sohbet, sağlayıcı/model seçimi, otomatik yönlendirme ve kota fallback, Patron ve otomatik işe alım, Ajan Odası Think/Split, kanal yönetimi, skill/SKILL.md, kota ve kayıtlar, kuyruk/durdurma, JSON yedekleme, IndexedDB/localStorage ve PWA kabuğu mevcut kaynak dosyalarında korunmuştur. Var olan state anahtarı ve HTML sekme kimlikleri değiştirilmemiştir.

## 1.3.0 eklemeleri
- Gerçek OpenAI-uyumlu tool-call ajanı: plan, onay, dosya araçları, değişiklik önerileri, komut/test çalıştırma ve devam döngüsü.
- Klasör oluşturma/geri alma ve git diff --stat.
- JSON yedeklerinde API anahtarları varsayılan olarak hariç.
- Mobil uyumlu Kodlama sekmesi, proje ağacı, metin arama ve editör.
- Yerel bridge: loopback-only, token doğrulaması, proje kökü sınırı, symlink ve hassas klasör engeli.
- Yazma/silme önerisi, diff önizlemesi, açık onay, işlem kaydı ve geri alma yedeği.
- Sabit izin listeli `git status` ve tanımlı npm check/test/build/lint script'leri; 60 sn timeout.
- Köprü güvenlik ve işlem akışı için Node testleri.
- GitHub Actions Android debug APK workflow; Android SDK kurulumu ve test adımları.

## Tamamlanmamış / doğrulanmayanlar
- Gemini/Anthropic için native tool-call adaptörü; mevcut ajan adaptörü OpenAI-uyumlu API ile çalışır.
- Toplu diff inceleme ve çoklu dosya değişikliklerini tek transaction olarak kabul/red.
- Tam terminal oturumu, süreç/iş yönetimi, gelişmiş IDE editörü ve mobil cihazdan masaüstü proje erişimi.
- API anahtarları için sunucu tarafı şifreli secret vault.
- Android SDK bu çalışma ortamında bulunmadığından APK derleme/kurulum/açılış testi. GitHub Actions workflow dosyası hazırlandı ancak uzaktaki Actions çalıştırması yapılmadı.

## Test
`npm run check` ve `npm test` bu ortamda çalıştırılır. APK ve gerçek Android cihaz doğrulaması ayrıca CI/cihaz gerektirir.
