# 1.3.0 — Değişiklik listesi

- Var olan `www/app.js` iş mantığı değiştirilmedi; mevcut sohbet/sağlayıcı/yönlendirme/Patron/Ajan Odası/kota/yedekleme state ve event handler'ları korundu.
- `www/index.html`: masaüstü ve mobil gezinmeye Kodlama sekmesi eklendi.
- `www/styles.css`: kod editörü, dosya ağacı, diff ve küçük ekran düzenleri eklendi; alt gezinme 6 sekmeye uyarlandı.
- `www/coding-agent.js`: plan → kullanıcı onayı → gerçek model tool-call → dosya araçları → test/inceleme döngüsü; çoklu dosya önerileri, klasör oluşturma, komut onayı, durdurma ve işlem kaydı.
- `www/app.js`: OpenAI-uyumlu kanallarda tool-call model adaptörü, 90 sn model timeout, 429/5xx yedek kanal denemesi ve ajan isteklerini kota istatistiklerine yazma.
- JSON yedeklerinde API anahtarları varsayılan olarak hariç tutulur.
- `bridge-server.mjs`: 127.0.0.1 üzerinde token doğrulamalı dosya köprüsü; proje kökü sınırı, symlink ve hassas klasör engeli, boyut sınırları, onay kapısı, işlem yedeği, komut allowlist ve timeout.
- `tests/bridge.test.mjs`: yetki, traversal engeli, onaysız yazmama, kabul, klasör oluşturma ve geri alma testi.
- `package.json`: check ve test komutları; sürüm 1.3.0.
- `www/sw.js`: yeni Kodlama panelini çevrimdışı kabuk önbelleğine ekleme ve cache sürümü yenileme.
- `.github/workflows/android-apk.yml`: Node/Java/Android SDK kurulumlu CI, JS/test kontrolü, Capacitor sync, debug APK assemble ve artifact upload.
- `KURULUM.md`, `DEVELOPMENT_ROADMAP.md`, `.gitignore` güncellendi.

## Bilinçli olarak tamamlandı denmeyenler
Gemini/Anthropic tool-call adaptörü, tam terminal oturumu, OS seviyesinde sandbox, sunucu tarafı API secret vault ve gerçek Android cihaz/kurulum testi tamamlanmamıştır. Canlı API ile ajan akışı uçtan uca doğrulanmamıştır.
