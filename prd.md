# Product Requirements Document (PRD)

# CREVORA Website

**Versi dokumen:** 1.2  
**Tanggal:** 29 November 2026  
**Status:** Implemented baseline / continuous improvement  
**Pemilik produk:** CREVORA  
**Repositori:** `yastar123/creave`

## Catatan Implementasi Klien - 29 November 2026

Delapan revisi klien pada website dan CMS telah diimplementasikan pada baseline ini:

- Section portfolio "Room for the unexpected" dihapus dari `/about`; stored section lama difilter dari hasil render.
- Marquee/wordmark besar di footer dihapus; navigasi, legal, social, kontak, copyright, dan Back to top dipertahankan.
- Heading reveal/clip dan spacing system diperkuat untuk mengurangi clipping vertikal dan overlap horizontal.
- Trusted By memperbaiki cache public setelah save collection, menambah judul `Professional experience with 10+ brands`, dan mendukung logo/name/url.
- Section "One studio — adapted to your business" menggunakan field CMS untuk judul, caption, CTA, dan tab/slide terstruktur.
- Section "Different by design" menggunakan field CMS untuk heading biasa/italic, label/link CTA, cover image/video, dan alt text.
- Paket Social Media kini menggunakan default klien: Silver Foundation N$9.900/bulan, Gold Growth N$17.900/bulan, dan Platinum Transformation Ask for pricing; CTA tiap paket dapat diedit.
- Header dan menu mobile memakai urutan kode Home, Services, About, Contact; submenu Services selalu memuat empat layanan dan tidak diduplikasi dari navbar CMS.
- Homepage kini berfokus pada hero, empat service cards, CTA kontak/WhatsApp, lalu footer. Industry tabs, Trusted by, Stats, Selected work, Why CREVORA, Process, dan Journal ditunda lewat flag `HOME_SECTIONS_ENABLED`; data serta komponennya tetap tersedia.
- `/work`, `/social-media-portfolio`, `/journal` dan detail turunannya tetap dapat dibuka langsung, tetapi tidak dipromosikan lewat tautan situs dan memakai `noindex, nofollow`.
- About mengikuti urutan serta copy yang terbaca pada website lama, tanpa galeri; sumber lama tidak memuat blok `#crevora-services`. Sinkronisasi CMS About tersedia melalui script dry-run dengan backup yang sama.
- Default Social Media dan Web mengikuti teks website lama. Override database dapat ditinjau dengan `npx tsx scripts/sync-legacy-service-copy.ts`; penerapan eksplisit memerlukan `--apply --backup <new-json-file>`, membuat snapshot sebelum transaksi menulis.
- Artikel memiliki status draft/published, CRUD terstruktur, slug unik, Markdown editor dengan preview, safe renderer, dan cover melalui media library/upload.

## 1. Ringkasan Eksekutif

Website CREVORA adalah situs fokus layanan dan konversi untuk studio kreatif independen di Windhoek, Namibia. Homepage mengarahkan pengunjung dari hero ke empat service cards, lalu ke Contact atau WhatsApp; About memperkuat positioning studio. Work, social media portfolio, dan Journal ditunda dari promosi situs dan dapat diaktifkan kembali, sementara halaman layanan dan route yang ada tetap dipertahankan.

Website dibangun sebagai aplikasi React yang dirender oleh server Express dan didukung PostgreSQL. TanStack Router mengelola navigasi, Vite menghasilkan bundle client dan SSR, serta CMS bawaan memungkinkan admin mengubah halaman, konten bersama, koleksi publik, media, dan melihat inquiry tanpa sistem CMS pihak ketiga.

Tujuan utama produk:

1. Membentuk persepsi CREVORA sebagai studio kreatif strategis yang premium dan terpercaya.
2. Menjelaskan layanan secara jelas kepada calon klien di Namibia maupun pasar internasional.
3. Menjelaskan kemampuan melalui empat layanan utama tanpa menonjolkan portofolio atau jurnal pada homepage.
4. Mengubah kunjungan menjadi percakapan bisnis dan inquiry yang tersimpan.
5. Memberi tim CREVORA kendali konten melalui CMS autentikasi.

## 2. Masalah dan Peluang

Bisnis di pasar Namibian membutuhkan partner yang dapat menghubungkan strategi, identitas visual, konten social media, video, dan website. Masalah yang ditangani CREVORA adalah:

- Bisnis terlihat aktif tetapi tidak memiliki arah strategi atau otoritas brand.
- Konten tidak konsisten dan sering tidak terhubung dengan tujuan bisnis.
- Brand identity tidak diterapkan secara konsisten di kanal digital.
- Website tidak membangun kepercayaan atau mengarahkan pengunjung ke tindakan.
- Calon klien kesulitan menemukan penjelasan layanan, harga, proses, dan cara memulai kerja sama.

Website memberikan satu jalur informasi yang terstruktur, dari positioning, detail layanan, bukti proyek, proses kerja, sampai channel konversi.

## 3. Sasaran Bisnis

| Tujuan | Ukuran keberhasilan |
|---|---|
| Peningkatan inquiry berkualitas | Jumlah inquiry valid yang tersimpan per periode |
| Meningkatkan minat pada layanan | Klik/detail pada halaman layanan |
| Memperkuat otoritas brand | Engagement pada work, social portfolio, dan journal |
| Mempermudah pengelolaan konten | Admin dapat mengubah halaman dan media tanpa deployment |
| Mendukung SEO organik | Halaman memiliki title, description, structured metadata, dan slug SEO |
| Menjaga performa | Lighthouse, waktu muat, dan penggunaan media tetap wajar |

## 4. Pengguna dan Persona

### 4.1 Pemilik bisnis atau decision maker

- Membutuhkan partner untuk meningkatkan persepsi, penjualan, atau kehadiran digital.
- Menginginkan kejelasan layanan, proses, investasi, dan bukti hasil.
- Sering menggunakan perangkat mobile.
- Preferensi kanal: WhatsApp, email, atau formulir.

### 4.2 Marketing or brand manager

- Membutuhkan detail eksekusi, social media, creative asset, brand guidelines, atau website.
- Membandingkan layanan, melihat portofolio, dan membutuhkan bukti kompetensi.
- Mengharapkan bahasa yang profesional, spesifik, dan terukur.

### 4.3 Pengelola konten CREVORA

- Membutuhkan akses aman ke CMS.
- Mengubah copy, media, menu, footer, packages, artikel, dan halaman.
- Melihat dan mencari inquiry yang masuk.
- Tidak harus memiliki kemampuan engineering untuk pembaruan standar.

### 4.4 Visitor umum

- Membaca artikel jurnal atau menelusuri layanan tanpa niat inquiry langsung.
- Harus bisa memahami brand, menavigasi situs, dan kembali ke layanan yang relevan.

## 5. Ruang Lingkup

### 5.1 Termasuk

- Website publik responsif dan server-rendered.
- Empat layanan utama dan halaman spesifik masing-masing.
- Homepage yang fokus pada services, dengan hero, service cards, CTA Contact/WhatsApp, dan footer.
- Section homepage Trusted by, industry tabs, stats, selected work, Why CREVORA, process, dan Journal ditunda/nonaktif melalui `HOME_SECTIONS_ENABLED`; kode, data, dan editor CMS tetap disimpan.
- Halaman About, Services, Work, project detail, social media portfolio, Journal, dan Contact; Work, social media portfolio, dan Journal tidak dipromosikan dan diberi `noindex`.
- Urutan menu atas dan mobile tetap di kode: Home, Services (dropdown empat layanan), About, Contact; tidak bergantung pada data navbar CMS.
- Artikel jurnal dengan kategori, pagination, dan detail artikel tetap tersedia sebagai route langsung yang tidak dipromosikan.
- Privacy Policy, Terms of Service, custom 404, dan maintenance page.
- Header dan menu mobile memakai urutan tetap di kode: Home, Services (dropdown empat layanan), About, Contact; footer selalu menyediakan Home, Services, About, Contact, Privacy, dan Terms.
- CMS untuk halaman, shared globals, collection content, dan media.
- Admin authentication, dashboard, inbox, dan protected APIs.
- Penyimpanan inquiry PostgreSQL.
- WhatsApp handoff setelah inquiry berhasil disimpan.
- Honeypot dan rate limiting.
- Legal consent sebelum inquiry disimpan.

### 5.2 Tidak termasuk pada baseline saat ini

- e-Commerce atau payment gateway.
- Customer portal atau login klien.
- CRM dua arah atau sinkronisasi email marketing.
- Kalender booking dan integrasi scheduling.
- Komentar atau akun publik.
- Notifikasi email atau WhatsApp otomatis setelah inquiry.
- Dashboard analitik internal dan attribution campaign.
- Manajemen status inquiry (baru, diproses, selesai).
- Export CSV atau CRM export.
- Role-based access di luar satu akun admin.
- Public comments, newsletter, atau transactional campaign.

### 5.3 Dependensi konten yang belum tersedia

- Real client logos untuk blok “Trusted By” harus ditambahkan hanya bila izin penggunaan tersedia.
- Social profile URLs harus diverifikasi sebelum dipublikasikan.
- Portofolio MORA, STRIDE, dan Feed Studies adalah concept work, bukan testimoni proyek klien terkomisioning.
- Mixkit memiliki lisensi yang dapat berubah; penggunaan stock footage harus ditinjau sebelum redistribusi atau pemakaian jangka panjang.

## 6. Informasi Arsitektur Situs

| Jalur | Kegunaan | Status |
|---|---|---|
| `/` | Homepage | Aktif |
| `/about` | Profil dan arah CREVORA | Aktif |
| `/services` | Ringkasan empat layanan | Aktif |
| `/social-media-management-namibia` | Social Media 360° | Aktif |
| `/brand-identity-namibia` | Brand identity dan visual systems | Aktif |
| `/creative-visuals-motion-namibia` | Creative visuals dan motion | Aktif |
| `/web-solutions-namibia` | Website dan solusi digital | Aktif |
| `/social-media-portfolio` | Portofolio social media/gallery | Direct / noindex / tidak ditautkan |
| `/work` | Index proyek terpilih | Direct / noindex / tidak ditautkan |
| `/work/:slug` | Detail project/case study | Direct / noindex / tidak ditautkan |
| `/journal` | Index artikel; filter kategori dan pagination | Direct / noindex / tidak ditautkan |
| `/journal/:slug` | Detail artikel | Direct / noindex / tidak ditautkan |
| `/contact` | Kontak dan inquiry form | Aktif |
| `/privacy-policy` | Kebijakan privasi | Aktif |
| `/terms` | Terms of service | Aktif |
| `/pages/:slug` | Custom CMS page placeholder/route | Terbatas pada baseline |
| `/maintenance` | Halaman maintenance opsional, default OFF; noindex saat aktif | Toggle Site settings |
| `/lumberjack` | Login dan dashboard CMS default; dapat dipindah melalui `ADMIN_PATH` | Protected |

### 6.1 Inventaris menu dan navigasi lengkap

#### Header desktop

| Elemen | Jalur/Perilaku | Sumber data |
|---|---|---|
| Logo CREVORA | `/` | CMS `settings.logo`, fallback `/crevora-logo.png` |
| Studio note | Teks samping logo | CMS `navbar.studioNote` |
| Primary navigation | Home, Services (dropdown 4 layanan), About, Contact | Urutan tetap di kode; tidak membaca menu CMS |
| Services | Membuka dropdown pada hover, focus, atau keyboard; membuka `/services` | CMS navbar + service collection |
| Social Media Marketing & Branding | `/social-media-management-namibia` | Service collection |
| Visual Brand Identity | `/brand-identity-namibia` | Service collection |
| Creative Content & Motion | `/creative-visuals-motion-namibia` | Service collection |
| Web & Digital Solutions | `/web-solutions-namibia` | Service collection |
| Mobile navigation | Overlay menu dengan urutan Home, Services, About, Contact | Urutan tetap di kode; tidak membaca menu CMS |

#### Menu mobile

- Menggunakan urutan tetap di kode: Home, Services, About, Contact.
- Services memiliki submenu accordion/dropdown.
- Setiap service menampilkan nomor urut dan menu note.
- Overlay memakai penguncian scroll body.
- ESC menutup overlay.
- Navigasi mereset state submenu setelah berpindah route.
- Link WhatsApp dan/atau CTA dapat tersedia pada bagian bawah overlay sesuai implementasi global.

#### Footer

Footer mengambil empat kelompok data:

1. `navbar`/CMS footer links sebagai primary footer navigation.
2. Legal links: Privacy Policy dan Terms of Service sebagai fallback.
3. Social profile collection atau CMS `footer.socialLinks`.
4. Shared settings: email, phone, WhatsApp, address, dan hours.

Footer wajib tetap memberikan jalur ke Home, Services, About, Contact, Privacy Policy, dan Terms. Link CMS ke Work, social media portfolio, atau Journal difilter.

### 6.2 Inventaris halaman lengkap

| Halaman | Komponen utama | Fungsi | Data CMS |
|---|---|---|---|
| Home | Hero, service cards, CTA Contact/WhatsApp, footer | Akuisisi dan positioning berfokus pada layanan | Page `home`, globals, collections |
| About | Hero, intro, direction, focus, collaboration | Menjelaskan studio dan filosofi | Page `about`, globals |
| Services | Hero, empat kartu showcase layanan, CTA kontak; accordion dan Selected work disembunyikan | Mengarahkan ke layanan spesifik | Page `services`, service collection |
| Social Media Management | Hero, visual, intro, packages, FAQ, approach | Menjual Social Media 360° | Page `social-media-management`, services |
| Brand Identity | Hero, visual, intro, coverage, benefits, audience, CTA | Menjual identity system | Page `brand-identity`, services |
| Creative Visuals & Motion | Hero, visual, intro, packages, benefits, audience, CTA | Menjual asset kreatif/motion | Page `creative-visuals`, services |
| Web Solutions | Hero, visual, intro, packages, FAQ, approach | Menjual website dan digital solution | Page `web-solutions`, services |
| Social Media Portfolio | Hero, phone-wall gallery, CTA | Menampilkan contoh konten feed | Page `social-media-portfolio`, gallery |
| Work index | Hero, project grid | Menampilkan selected work | Page `work`, projects |
| Project detail | Hero/cover, challenge, approach, result, gallery | Menjelaskan satu proyek | CMS collections `projects` |
| Journal index | Hero, category filter, paged grid | Menelusuri insight | Page `journal`, articles |
| Article detail | Cover, metadata, article body, related service | Membaca satu artikel | Articles collection |
| Contact | Hero, intro, contact details, inquiry form | Menghasilkan lead | Page `contact`, services, settings |
| Privacy Policy | Legal sections | Menjelaskan pemrosesan data | CMS page/legal copy |
| Terms | Legal sections | Menjelaskan ketentuan pemakaian | CMS page/legal copy |
| Maintenance | Logo, maintenance text, WhatsApp CTA | Menunjukkan mode pemeliharaan | Page `maintenance`, settings |
| Custom CMS page | Title dan section capability sesuai editor | Page promosi/internal tambahan | `cms_pages` custom |
| Login / Sign-in | Email/password form | Autentikasi admin | Environment |
| Admin | CMS dashboard | Pengelolaan website | Protected APIs |
| 404 | Error copy, helpful links, CTA | Recovery dari route salah | Static fallback |

### 6.3 State dan perilaku halaman

- Loading state untuk CMS custom page dan CMS React Query ditampilkan sebagai status.
- Route artikel atau proyek yang tidak ditemukan memakai not-found component.
- Route tanpa match memakai custom 404.
- Error boundary root menyediakan retry dan tautan kembali ke home.
- Navigasi route menggunakan TanStack Router.
- Route metadata diperbarui pada client dan diterapkan pada page head.

## 6A. Matriks fitur implementasi

| Area | Fitur | Baseline | Admin |
|---|---|---|---|
| Homepage | Hero, services, CTA; Trusted by, industry tabs, stats, work, why, process, journal ditunda via `HOME_SECTIONS_ENABLED` | Wajib | Edit `home` |
| Navigation | Desktop dropdown, mobile overlay, shared footer | Wajib | Edit globals navbar/footer |
| Layanan | Ringkasan dan empat halaman detail | Wajib | Edit collections/pages |
| Portfolio | Project index/detail dan gallery | Tersedia langsung, tidak dipromosikan | Edit projects/gallery |
| Jurnal | Filter kategori, pagination, detail artikel | Tersedia langsung, noindex/tidak dipromosikan | Edit articles |
| Kontak | Validasi, consent, honeypot, WhatsApp handoff | Wajib | Lihat/enquiri dari inbox |
| CMS | Page/section editor, preview, globals, collections | Wajib | Admin |
| Media | Upload, list, image/video selection | Wajib | Admin |
| Inbox | Search, pagination, expand details | Wajib | Admin |
| Legal | Privacy dan terms | Wajib | Static/CMS page |
| Maintenance | No-index maintenance page | Wajib | CMS section/status |

## 7. Layanan dan Model Bisnis

Empat layanan utama didefinisikan sebagai collection CMS:

1. **Social Media Marketing & Branding**
   - Strategy dan positioning.
   - Organic short-form video untuk Instagram Reels dan TikTok.
   - Content planning, management, dan reporting.
   - Paket default klien: Silver Foundation N$9.900/bulan, Gold Growth N$17.900/bulan, dan Platinum Transformation dengan harga atas permintaan.

2. **Visual Brand Identity**
   - Logo systems.
   - Color palette dan typography.
   - Brand guidelines.
   - Rebranding dan visual identity framework.

3. **Creative Content & Motion**
   - Social media design.
   - Campaign assets.
   - Short-form video dan editing.
   - Motion graphics.

4. **Web & Digital Solutions**
   - Business websites.
   - Landing pages.
   - Responsive digital experiences.
   - Paket Silver, Gold Growth, dan Bespoke Web Solutions.

Harga website yang ditampilkan pada package baseline:

- Silver Website: N$12,900 satu kali.
- Gold Growth: N$18,900 satu kali.
- Bespoke Web Solutions: harga atas permintaan.
- Paket social media: harga atas permintaan.

Semua harga dan copy paket dapat dikelola melalui CMS collections.

## 8. Produk dan Fitur Publik

### 8.1 Global navigation

- Logo CREVORA di header.
- Link utama dapat dikonfigurasi dari CMS.
- Menu Services menampilkan empat service item beserta nomor dan catatan.
- Header memiliki mode dark untuk homepage dan state scrolled.
- Mobile menu membuka overlay.
- ESC menutup menu dan body tidak boleh dapat discroll saat overlay terbuka.
- Footer menampilkan primary links, legal links, social profiles, dan shared contact details.
- Skip link menuju `#main-content` tersedia.

### 8.2 Homepage

Homepage saat ini terdiri atas section berikut:

1. Full-viewport bold hero menggunakan gambar obsidian lokal atau media CMS.
2. Brand heading dan body; CTA hero nonaktif melalui `HOME_SECTIONS_ENABLED` agar blok kontak penutup menjadi satu-satunya CTA homepage.
3. Service cards dalam dua kolom editorial; desktop bergantian posisi, mobile caption lalu video.
4. CTA kontak sederhana dengan tombol Contact dan WhatsApp.
5. Footer.

Section Trusted by, industry tabs, studio statistics, Selected work, Why CREVORA, process, dan Journal tetap tersimpan di kode/data tetapi nonaktif lewat `HOME_SECTIONS_ENABLED`.

#### Kebutuhan hero

- Tinggi hero 100svh tanpa pixel cap.
- Gambar/visual monochrome full bleed.
- Teks utama tetap dapat dibaca pada layar pendek.
- Tidak dipin saat scroll.
- Heading utama adalah `h1`.
- Media dapat diganti melalui CMS atau memakai fallback lokal.

#### Kebutuhan service cards

- Menggunakan fallback Mixkit stock footage yang tercantum dalam `src/assets/videos/SOURCES.md`.
- Media dapat diganti melalui CMS service atau homepage media overrides.
- Video dimuat mendekati viewport dan diputar hanya saat terlihat.
- Ada global play/pause control untuk service footage.
- Saat berkurang gerak, animasi scroll dinonaktifkan.
- Satu-shot IntersectionObserver reveal dipertahankan.
- Scroll drift dipakai hanya pada caption dan dibatasi agar tidak menabrak media.

### 8.3 About

- Hero dengan headline, positioning, dan CTA WhatsApp.
- Bagian Who We Are.
- Direction/Focus/Collaborate pillars.
- CMS fields dapat mengubah copy.

### 8.4 Services overview

- Menampilkan semua service dalam accordion.
- First service terbuka secara default.
- Menampilkan core focus label pada social media service.
- Link ke halaman layanan terkait.
- Menampilkan selected work dan dialog preview proyek.

### 8.5 Service detail pages

Setiap detail page memiliki:

- Hero/editorial heading.
- Eyebrow berbasis layanan.
- Main introduction.
- Image/video showcase.
- Cards, benefits, audience, package, FAQ, atau CTA sesuai page type.
- Link WhatsApp dan inquiry.
- Metadata SEO spesifik route.

Konten diperbolehkan dari CMS. Collection content juga mengatur packages, tags, descriptions, dan service data.

### 8.6 Work

- Index proyek dari collection `projects`.
- Setiap item menampilkan cover image/video, year, name, dan category.
- Link menuju `/work/:slug`.
- Detail page menampilkan challenge, approach, result, cover, dan gallery.
- Project concept secara jelas ditandai sebagai concept work bila belum ada klien real.

### 8.7 Social media portfolio

- Gallery gambar/video dalam layout phone-wall.
- Setiap item menampilkan title dan platform label.
- Data berasal dari collection `gallery`.
- Heading menyatakan bahwa konten adalah sample work.

### 8.8 Journal

- Daftar artikel dengan cover media.
- Filter kategori melalui query string `category`.
- Pagination 6 artikel per halaman melalui query `page`.
- Invalid atau terlalu besar page harus bisa jatuh ke halaman valid.
- Detail artikel menampilkan category, date, author, body, cover, dan related service.

### 8.9 Contact

Form memiliki field:

- Full name, wajib; 2–100 karakter.
- Brand/company, opsional; maksimum 120 karakter.
- Email, wajib; format email valid; maksimum 255 karakter.
- Phone, wajib; 7–20 karakter; hanya angka, spasi, `+`, `-`, dan tanda kurung.
- Primary interest, wajib, berasal dari daftar service CMS.
- Message, wajib; 10–1000 karakter.
- WhatsApp contact permission, boolean.
- Privacy consent, wajib.
- Honeypot hidden field.

Perilaku:

- Submission disimpan hanya setelah validasi client dan server serta consent.
- Setelah berhasil, sistem menampilkan success state dan link Continue to WhatsApp.
- Setelah dibuka, WhatsApp berisi ringkasan yang telah diisi pengunjung.
- Inquiry tersimpan di PostgreSQL.
- Gagal penyimpanan menampilkan pesan error yang aman.
- Honeypot yang terisi dihasilkan response 202 dan tidak disimpan.

### 8.10 Legal and system pages

- Privacy Policy dan Terms memiliki updated date.
- 404 menampilkan navigasi alternatif.
- Maintenance page memakai `noindex, nofollow`.
- Error boundary menyediakan retry dan go home.

## 9. CMS dan Admin

### 9.1 Autentikasi

- Admin login menerima email dan password.
- Kredensial efektif berasal dari `CMS_ADMIN_EMAIL` dan `CMS_ADMIN_PASSWORD`.
- Legacy `ADMIN_EMAIL` dan `ADMIN_PASSWORD` dipakai hanya sebagai fallback.
- `ADMIN_PATH` mengubah URL login/dashboard dari default `/lumberjack`. Hanya huruf kecil, angka, dan `-` (3–40 karakter); route publik dan `/api` dilarang. `/admin`, `/login`, dan `/sign-in` mengembalikan 404.
- Password dashboard disimpan sebagai hash scrypt; password environment hanya berlaku sebagai bootstrap sebelum hash disimpan.
- Perubahan password menaikkan `session_version` sehingga seluruh sesi lama ditolak.
- `SESSION_SECRET` digunakan untuk sign HMAC JWT.
- Session lifetime 8 jam.
- Cookie:
  - HTTP-only.
  - Secure pada production.
  - SameSite strict.
  - Path `/`.
- Login dibatasi 10 percobaan per 5 menit.
- CMS APIs dilindungi dengan admin guard.

### 9.2 Dashboard overview

- Editable pages.
- Saved sections.
- Contact requests.
- Recent contact requests.
- Quick access untuk edit content dan inbox.

### 9.3 Pages editor

- Daftar built-in CMS page.
- Built-in page dapat memiliki section type:
  - hero
  - text
  - image-text
  - cards
  - gallery
  - faq
  - stats
  - cta
  - contact
- Section dapat diedit, diaktifkan, dinonaktifkan, dan diurutkan sesuai implementasi editor.
- Kontrol "Show on page" tersedia untuk section built-in pada empat halaman layanan dan untuk section custom page; section built-in lain belum memiliki kontrol visibilitas khusus.
- Section tersimpan lama tanpa field `enabled` diperlakukan aktif. Section nonaktif tidak dirender pada halaman publik atau SSR; jika hero layanan nonaktif, heading H1 tetap tersedia secara visually hidden.
- Field dapat mencakup text, image, video, JSON media override, dan lists.
- Built-in page memiliki default sections yang digabung dengan stored sections.
- Untuk field teks CMS, key yang tidak ada memakai default kode; string kosong yang tersimpan adalah pilihan eksplisit untuk menyembunyikan teks. Pages editor menampilkan petunjuk ini untuk field judul.
- Sebelum perubahan terkait field kosong diterapkan ke production, jalankan `npx tsx scripts/list-empty-cms-page-fields.ts` dengan `DATABASE_URL` read-only untuk mendaftar `page_id`, section, dan field yang tersimpan sebagai `""`. Script hanya menjalankan transaksi `READ ONLY` dan tidak mengubah data.
- Brand Identity coverage memiliki field `Heading connector`, default `your`; kosongkan field ini di Pages editor bila connector tersebut mengulang kata yang sudah ada pada bagian pertama judul. Creative visuals packages mengedit connector `the` bersama field akhir judul, tanpa kata statis tambahan.
- Privacy Policy dan Terms menggunakan section CMS `policy` dan `terms`; judul, daftar isi (`items`), dan tanggal `updated` dapat diedit di page editor. Nilai tanggal bawaan menjadi fallback untuk data lama.
- Admin dapat membuat dan menghapus custom page.
- Custom page memakai slug `/pages/:slug`.
- URL slug harus unik.
- Payload page dibatasi sekitar 400 KB; body JSON untuk penyimpanan section dapat mencapai batas tersebut, sementara endpoint lain tetap memakai batas body yang lebih kecil.
- Perubahan disimpan ke PostgreSQL.
- Pada koleksi Services, `Title` mengatur nama di menu layanan, daftar Services, dan formulir kontak; `Short` mengatur nama kartu homepage dan dapat memakai baris baru. Jika `Short` kosong, kartu memakai `Title`. Copy hero halaman layanan diedit terpisah di Pages editor. Script `scripts/sync-brand-identity-name.ts` hanya mengganti nilai lama yang persis cocok, default-nya dry-run, dan memerlukan backup eksplisit untuk `--apply`.

### 9.4 Shared globals

Admin mengelola tiga grup:

- `navbar`: studio note, primary links, mobile links, services menu label.
- `footer`: footer links, legal links, social links.
- `settings`: logo, email, phone, WhatsApp, address, hours, availability, banner, maintenance visibility, and editable preloader copy.
- Preloader fields control the upper-left and upper-right labels plus the first, italic, and last parts of its large text. Defaults are “Social Media Marketing Agency”, “Windhoek — NA”, and “Make them stop.” Empty values use those defaults; SSR and hydration share the same values.

### 9.5 Public collections

Collection yang tersedia:

- `services`
- `projects`
- `articles`
- `gallery`
- `trustedBy`
- `socials`
- `legalLinks`

Validasi collection:

- Setiap collection memiliki unique identity.
- Payload dibatasi 700 KB.
- Service package dan project gallery dapat memakai struktur JSON.
- Media library dipilih sebagai image/video field.

### 9.6 Media library

- Format: JPG, PNG, GIF, WebP, AVIF, MP4, dan WebM.
- Maksimum 100 MB per file.
- Maksimum satu file per upload.
- File disimpan pada `public/uploads/`.
- URL publik berbentuk `/uploads/<uuid>.<extension>`.
- Upload memeriksa MIME/detected file type, bukan ekstensi saja.
- Admin dapat melihat, menggunakan, dan menghapus aset media UUID versi 4.
- Penghapusan dibatasi admin guard dan rate limit, memeriksa pemakaian di collections, page sections, globals, serta default CMS bawaan. Aset terpakai menghasilkan `409` dan hanya dapat dihapus setelah konfirmasi eksplisit tahap kedua; data CMS tidak diubah otomatis.
- Sebelum penghapusan massal, backup `public/uploads/` beserta database.
- `public/uploads/` harus dibackup bersama database.
- Folder uploads tidak dilacak Git.

### 9.7 Contact inbox

- Menampilkan inquiry terbaru.
- Menyediakan pencarian nama, company, email, interest, dan message.
- Pagination 12 item per halaman di UI.
- API mendukung page size 1–50.
- Inquiry dapat diperluas untuk melihat detail.
- Tombol email dan telepon terhubung ke `mailto:` dan `tel:`.
- Consent WhatsApp ditampilkan bila diberikan.

## 10. API Requirements

### 10.0 Konvensi API

- Content type JSON untuk API JSON.
- Requests dibatasi JSON body 12 KB secara global untuk server Express.
- Protected CMS dan media API memakai HTTP-only session cookie.
- Response list CMS memakai `Cache-Control: no-store`.
- Upload media memakai multipart form field bernama `file`.
- API error dikembalikan sebagai `{ "error": "..." }`; beberapa response validasi juga berisi `fieldErrors` atau `details`.

### 10.1 Matriks endpoint lengkap

| Metode | Endpoint | Auth | Request utama | Sukses | Gagal utama |
|---|---|---:|---|---|---|
| GET | `/api/health` | Publik | Tidak ada | `200` `{ ok, database }` | `503` database unavailable |
| POST | `/api/contact` | Publik + rate limit | `{ name, company, email, phone, interest, message, whatsappOk, privacyConsent, honeypot }` | `201 { ok: true }`; honeypot `202` | `400`, `503`, `429` |
| POST | `/api/auth/login` | Publik + rate limit | `{ email, password }` | `200 { authenticated, email, adminPath }` + cookie | `400`, `401`, `503`, `429` |
| GET | `/api/auth/session` | Cookie | Tidak ada | `{ authenticated, email?, adminPath }` | Tetap mengembalikan `{ authenticated:false, adminPath }` |
| POST | `/api/auth/logout` | Publik | Tidak ada | `200 { authenticated:false }` | Tidak ada |
| POST | `/api/cms/admin/password` | Admin + rate limit | `{ currentPassword, newPassword }` | `200 { ok:true }`; sesi saat ini diperbarui | `400`, `401`, `429` |
| GET | `/api/cms/public-collections` | Publik | Tidak ada | `{ content }` | Database/server error |
| GET | `/api/cms/public/:pageId` | Publik | `pageId` atau custom route | `{ page, sections }` | `404` jika page tidak ada |
| GET | `/api/cms/public-globals` | Publik | Tidak ada | `{ globals }` | Database/server error |
| GET | `/api/cms/admin/collections` | Admin | Tidak ada | `{ content }` | `401` |
| PUT | `/api/cms/admin/collections/:collectionKey` | Admin | `{ items }` | `{ ok, collectionKey, items }` | `400`, `404`, `413`, `401` |
| GET | `/api/cms/admin/inquiries` | Admin | `page`, `pageSize`, `search` | `{ inquiries, total, page, pageSize }` | `400`, `401` |
| GET | `/api/cms/admin/pages` | Admin | Tidak ada | `{ pages }` | `401` |
| POST | `/api/cms/admin/pages` | Admin | `{ title, slug }` | `201 { page }` | `400`, `409`, `401` |
| PATCH | `/api/cms/admin/pages/:pageId` | Admin | `{ title, slug }` untuk custom page | `{ page }` | `400`, `404`, `409`, `401` |
| DELETE | `/api/cms/admin/pages/:pageId` | Admin | Tidak ada | `{ ok, pageId }` | `404`, `401` |
| PUT | `/api/cms/admin/pages/:pageId` | Admin | `{ sections }` | `{ ok, sections, updatedAt }` | `400`, `404`, `413`, `401` |
| GET | `/api/cms/admin/globals` | Admin | Tidak ada | `{ globals }` | `401` |
| PUT | `/api/cms/admin/globals/:key` | Admin | `{ content }` | `{ ok, key, content, updatedAt }` | `400`, `404`, `413`, `401` |
| GET | `/api/cms/admin/media` | Admin | Tidak ada | `{ assets }` | `401` |
| POST | `/api/cms/admin/media` | Admin | Multipart `file` | `201 { asset }` | `400`, `413`, `415`, `401` |

### 10.2 Public APIs rinci

- `GET /api/health`
  - Mengembalikan status database.
  - `503` bila database tidak tersedia.
- `POST /api/contact`
  - Validasi Zod.
  - Rate limit 8 request per 15 menit.
  - Menyimpan inquiry jika valid dan consent tersedia.
- `GET /api/cms/public-collections`
- `GET /api/cms/public/:pageId`
- `GET /api/cms/public-globals`

### 10.3 Authentication APIs rinci

- `POST /api/auth/login`
- `GET /api/auth/session`
- `POST /api/auth/logout`

### 10.4 Protected CMS APIs rinci

- `GET /api/cms/admin/collections`
- `PUT /api/cms/admin/collections/:collectionKey`
- `GET /api/cms/admin/inquiries`
- `GET /api/cms/admin/pages`
- `POST /api/cms/admin/pages`
- `PATCH /api/cms/admin/pages/:pageId`
- `DELETE /api/cms/admin/pages/:pageId`
- `PUT /api/cms/admin/pages/:pageId`
- `GET /api/cms/admin/globals`
- `PUT /api/cms/admin/globals/:key`
- `GET /api/cms/admin/media`
- `POST /api/cms/admin/media`

Semua protected CMS/media route wajib memiliki admin session valid.

## 11. Data Model

### 11.1 Skema PostgreSQL lengkap

Database default memakai schema `public`. Semua tabel menggunakan `IF NOT EXISTS` atau additive migration untuk menjaga data existing.

### 11.2 `contact_inquiries`

- `id`: BIGSERIAL primary key.
- `name`: VARCHAR(100), wajib.
- `company`: VARCHAR(120), nullable.
- `email`: VARCHAR(255), wajib.
- `phone`: VARCHAR(20), wajib.
- `interest`: VARCHAR(120), wajib.
- `message`: VARCHAR(1000), wajib.
- `whatsapp_ok`: BOOLEAN.
- `privacy_consent_at`: TIMESTAMPTZ, wajib saat insert.
- `created_at`: TIMESTAMPTZ.
- Index descending pada `created_at`.
- Nama index: `contact_inquiries_created_at_idx`.
- Isi PII tidak boleh diexpose melalui public API.

### 11.3 `cms_admins`

- `email`: VARCHAR(255), primary key.
- `password_hash`: hash scrypt dengan salt acak; password plaintext tidak disimpan.
- `session_version`: integer yang dinaikkan saat password diubah atau direset.
- `password_changed_at`: TIMESTAMPTZ.
- `created_at`: TIMESTAMPTZ.
- Tabel menyimpan identitas admin dan state password/sesi; password env hanya dipakai sebagai bootstrap.

### 11.4 `cms_pages`

- `page_id`: VARCHAR(100), primary key.
- `title`: text.
- `route`: text.
- `is_custom`: boolean.
- `sections`: JSONB.
- `sections_seeded`: boolean.
- `updated_at`: TIMESTAMPTZ.
- Unique route index untuk route yang tidak kosong.
- Route unik dibuat sebagai partial unique index: `cms_pages_route_unique_idx`.
- Stored sections dari built-in page digabung dengan default section saat public/admin API ditampilkan.
- `sections_seeded` dipakai sebagai state migration; `title`, `route`, `is_custom`, dan `sections_seeded` ditambahkan secara additive bila kolom lama belum ada.

### 11.5 `cms_globals`

- `content_key`: VARCHAR(40), primary key.
- `content`: JSONB.
- `updated_at`: TIMESTAMPTZ.
- Key baseline: `navbar`, `footer`, dan `settings`.
- Public response memakai default CMS di-code dengan nilai tersimpan yang di-merge sebagai override.

### 11.6 `cms_content_collections`

- `collection_key`: VARCHAR(40), primary key.
- `items`: JSONB.
- `updated_at`: TIMESTAMPTZ.
- Collection key baseline: `services`, `projects`, `articles`, `gallery`, `trustedBy`, `socials`, dan `legalLinks`.

### 11.7 Koleksi dan identity

| Collection | Identity wajib | Item fields utama |
|---|---|---|
| `services` | `title` atau `to` sesuai validator | title, to, menuNote, short, description, tags, detail, image, video, price, packages |
| `projects` | `slug` | slug, name, client, year, category, services, image, video, alt, title, description, challenge, approach, result, gallery |
| `articles` | `slug` | slug, category, title, excerpt, date, author, body, related, image, video, imageAlt |
| `gallery` | `title` | title, category, image, video, alt |
| `trustedBy` | `name` | name, logo, url |
| `socials` | `name` atau `url` sesuai validator | name, url |
| `legalLinks` | `title` atau `to` sesuai validator | title, to |

Identity setiap record harus unik dalam collection. Konflik identity atau record invalid ditolak server sebelum penyimpanan.

## 12. Teknologi

### 12.1 Client

- React 19.
- TanStack React Router.
- TanStack React Query.
- TypeScript.
- Vite 8.
- Tailwind CSS 4 dan CSS custom.
- Radix UI dan Lucide React.
- React Hook Form dan Zod pada halaman terkait.
- Lenis untuk scroll enhancement.

### 12.2 Server

- Node.js 22.12 atau lebih tinggi.
- Express 5.
- TypeScript dijalankan dengan `tsx`.
- SSR custom untuk route rendering.
- PostgreSQL  melalui `pg`.
- Multer untuk media uploads.
- `file-type` untuk validasi content.
- Express rate limit untuk auth dan contact form.

### 12.3 Testing

- Vitest.
- Testing Library.
- jsdom.
- Test suite mencakup routing, CMS APIs, auth, media, page content, preview, social profile, navigation, dan komponen.

## 13. UX dan Visual Requirements

### 13.1 Arah visual

- Editorial premium.
- Monochrome/obsidian sebagai visual utama.
- Warna dasar near-black, off-white, dan white.
- Kontras kuat.
- Typographic hierarchy dengan heading besar.
- Tata letak editorial, whitespace luas, dan framing foto.
- Animasi halus yang tidak mengganggu pembacaan.

### 13.2 Motion

- Reveal heading and cards memakai IntersectionObserver.
- Heading wrapper reversible agar accessible heading name tetap utuh.
- Scroll animation dibatasi memakai rAF throttling.
- Reveal dihentikan atau dikurangi pada `prefers-reduced-motion`.
- Scroll listener menghapus work saat tidak diperlukan.
- Mobile tidak boleh mengalami overlap antara caption dan footage.

### 13.3 Mobile

- Setiap service card menumpuk:
  1. caption di kiri;
  2. media/video.
- Mobile header menggunakan overlay penuh.
- Contact form memakai satu kolom.
- Journal dan work mengikuti lebar layar.
- Video mematuhi width 100% dan aspect.
- Floating elements tidak menutupi heading atau action.

### 13.4 Desktop

- Service layout memakai dua kolom dengan posisi media/caption bergantian.
- Header sticky dan berespons terhadap scroll.
- Marquee klien dapat berjalan kontinu.
- Project dialog dapat menampilkan media dan detail.

## 14. Accessibility Requirements

- Semua heading memiliki urutan semantik yang benar.
- Primary heading pada setiap page adalah `h1`.
- Semua icon-only button memiliki `aria-label`.
- Form field terhubung ke label dan error.
- Status success/error memakai `role=status` atau `role=alert`.
- Mobile menu mendukung ESC dan focus trap sederhana.
- Media dengan informasi penting memakai alt text.
- Decorative media memakai alt kosong.
- Video wajib muted, loop, dan `playsInline`.
- Animasi harus menghormati reduced motion.
- Skipping ke main content tersedia.
- Warna teks dan background harus memenuhi kontras yang layak.
- Navigation menggunakan anchor/Link serta states yang semantik.

## 15. SEO dan Metadata

Setiap route utama memiliki:

- Title unik.
- Meta description.
- Open Graph title dan description.
- Twitter card.
- Canonical URL pada build page head.
- Robots metadata bila appropriate.
- OG image pada route yang memilikinya.

`/maintenance` default OFF dan memberikan 404 umum; saat diaktifkan dari Site settings, halaman tampil dengan `noindex, nofollow`. `/pages/:slug` baseline memakai `noindex` sampai fitur title dan indexing diperluas.

Indexability dan struktur:

- Slug deskriptif berbahasa Inggris.
- Headings mencerminkan topik halaman.
- Link internal menghubungkan layanan, work, journal, dan contact.
- Sitemap dan structured data belum menjadi bagian baseline dan harus menjadi backlog SEO lanjutan.
- Custom page route harus mendapatkan metadata CMS sebelum mengaktifkannya sebagai halaman indexable.

## 16. Performance Requirements

- Hero image dibundle dan dimuat eagerly.
- Media non-hero memakai lazy loading.
- Service video memakai IntersectionObserver dan preload metadata.
- Video jauh dari viewport tidak dimuat.
- Video berhenti saat tidak visible atau halaman hidden.
- Produk menggunakan poster image bila video gagal.
- CMS public content tidak memakai cache browser.
- Assets perlu memiliki ukuran dan format yang efisien.
- SSR mengurangi blank state pada render awal.
- Build produksi menghasilkan client dan SSR bundle terpisah.

### 16.1 Target operasional

Target awal yang direkomendasikan:

- LCP pada first viewport di bawah 2.5 detik pada jaringan normal.
- CLS mendekati nol untuk hero dan media.
- API public normal di bawah 500 ms bila database sehat.
- No blocking scroll handler pada animasi.
- Bundle dan media besar tidak dimuat sebelum dibutuhkan.

## 17. Security Requirements

- Jangan menaruh secret pada client atau Git.
- Admin session disimpan sebagai HTTP-only cookie.
- Password disimpan sebagai env value, bukan dalam database.
- Cookie secure pada production.
- Login, CMS, dan media routes harus terlindungi.
- Contact form memakai server-side Zod validation.
- Contact request dibatasi rate limit.
- Honeypot menolak bot submission secara diam-diam.
- Privacy consent dicatat dengan timestamp.
- CMS JSON dibatasi ukuran.
- Upload memvalidasi detected file type dan batas 100 MB.
- Database URL hanya tersedia pada server.
- Error database tidak mengungkap detail internal ke client.
- `DATABASE_URL` production tidak boleh digunakan untuk target development.

## 18. Validasi dan Error Handling

### 18.1 Client

- Menampilkan inline error pada field.
- Menandai field invalid dengan `aria-invalid`.
- Menunjukkan status sending dan mencegah submit ganda.
- Menjaga formulir dan CTA dapat dicoba ulang.
- Menampilkan pesan gagal yang dapat dipahami.

### 18.2 Server

- `400` untuk payload atau parameter invalid.
- `401` untuk admin auth yang hilang atau tidak valid.
- `409` untuk slug CMS duplicate.
- `409` untuk file media yang masih direferensikan tanpa konfirmasi penghapusan eksplisit.
- `413` untuk collection/page/upload yang terlalu besar.
- `415` untuk tipe upload tidak didukung.
- `503` untuk database atau konfigurasi tidak tersedia.
- `404` untuk halaman/API/resource tidak ditemukan.

### 18.3 CMS preview

- `StudioShell` mendukung postMessage preview berbasis origin.
- Preview hanya menerima update untuk pageId aktif.
- CMS editor dapat mempreview page dan global changes.

## 19. Environment dan Deployment

### 19.1 Environment variables

- `DATABASE_URL`
- `CMS_ADMIN_EMAIL`
- `CMS_ADMIN_PASSWORD`
- `ADMIN_PATH`, optional, default `/lumberjack`
- `SESSION_SECRET`
- `PORT`, default 5000
- `NODE_ENV`
- `DB_PUSH_TARGET`
- `DB_PUSH_CONFIRM_PRODUCTION`
- `ADMIN_EMAIL` dan `ADMIN_PASSWORD` sebagai fallback legacy; jangan diprioritaskan jika CMS_* tersedia.

Variabel legacy `ADMIN_EMAIL` dan `ADMIN_PASSWORD` dapat dipakai hanya untuk kompatibilitas lama.
`SESSION_SECRET` minimal direkomendasikan sebagai random secret kuat dan tidak boleh disalin ke client. Perubahan secret menyebabkan session aktif lama menjadi tidak valid dan admin harus login lagi.

Reset password darurat tidak tersedia melalui email atau UI publik. Jalankan `npx tsx scripts/reset-admin-password.ts` secara interaktif. Script menerima password hanya lewat prompt tersembunyi, menolak password kurang dari 12 atau lebih dari 128 karakter, dan menolak reset production kecuali `NODE_ENV=production`, `DB_PUSH_TARGET=production`, dan `DB_PUSH_CONFIRM_PRODUCTION=YES` diset.

### 19.1.1 Batas dan mode runtime

- Express memakai JSON body limit 12 KB.
- Contact form API memiliki window 15 menit dan limit 8.
- Login API memiliki window 5 menit dan limit 10.
- Upload media memakai limit 100 MB dan satu file per request.
- Session cookie hidup 8 jam.
- CMS page payload dibatasi sekitar 400 KB.
- CMS collection payload dibatasi sekitar 700 KB.
- CMS globals payload dibatasi sekitar 100 KB.

### 19.2 Minimum runtime

- Node.js 22.12 atau lebih baru.
- PostgreSQL dengan user yang dapat membuat tabel dan index.
- HTTPS untuk production agar secure cookie dapat bekerja.

### 19.3 Deployment flow

1. Set environment production.
2. Jalankan `npm ci`.
3. Jalankan `npm run build`.
4. Terapkan schema secara eksplisit dengan db:push.
5. Backup database dan `public/uploads/`.
6. Jalankan `npm run start`.
7. Letakkan Express di belakang HTTPS reverse proxy.
8. Verifikasi `/api/health`.

### 19.4 Schema workflow

- Schema source adalah `server/schema.sql`.
- Schema tidak boleh dipush ke production dengan target ambigu.
- Production push memerlukan:
  - `DB_PUSH_TARGET=production`
  - `DB_PUSH_CONFIRM_PRODUCTION=YES`
- Schema push bersifat additive dan tidak boleh mengganti atau menghapus content.

### 19.5 Backup, restore, dan operasi

Backup minimum mencakup:

1. PostgreSQL database dan schema CMS.
2. `public/uploads/` beserta seluruh UUID media.
3. Environment secret secara aman dan terpisah dari backup repository.
4. Build/deployment artifact bila hosting membutuhkan rollback cepat.

Frekuensi minimum yang direkomendasikan:

- Database harian dengan retensi menyesuaikan kebijakan bisnis.
- Upload media pada setiap perubahan atau sinkronisasi dengan database backup.
- Test restore berkala pada environment terpisah.
- Backup sebelum db push production atau pembaruan besar CMS.

Restore harus memulihkan database dan media pada versi yang kompatibel. Menyelesaikan database restore tanpa media akan membuat URL CMS patah, sedangkan restore media tanpa database akan memunculkan aset yang tidak terreferensi.

## 20. Development Commands

- `npm run dev`: development server dan HMR.
- `npm run build`: build client dan SSR.
- `npm run preview`: preview build.
- `npm run start`: production server.
- `npm run db:push`: apply schema.
- `npm test`: Vitest suite.
- `npm run lint`: ESLint.
- `npm run format`: Prettier.

## 21. Test Requirements

### 21.1 Functional

- Route setiap halaman publik ter-render dan memiliki metadata.
- 404 route menampilkan fallback.
- Service links menuju route yang benar.
- Journal filtering dan pagination bekerja.
- Project slug valid dan invalid ditangani.
- Contact validation menolak data tidak lengkap.
- Honeypot tidak menyimpan inquiry.
- Inquiry valid tersimpan dan privacy consent ditulis.
- WhatsApp continuation dibangun dari form data.

### 21.2 CMS

- Login sukses, gagal, dan logout bekerja.
- Protected APIs menolak session invalid.
- Page sections dapat dibaca, disimpan, dan merged dengan defaults.
- Custom page create, update, delete, dan duplicate slug bekerja.
- Collection update memakai schema dan unique identity.
- Globals dapat disimpan dan publik dibaca.
- Media hanya menerima format dan ukuran yang didukung.
- Detected MIME tidak cocok dengan content yang diunggah ditolak.

### 21.3 UI

- Mobile navigation dapat dibuka/ditutup dan ESC bekerja.
- Header mengikuti scroll state.
- Responsive layout tidak overlap.
- Reduced-motion mengubah perilaku animasi.
- Video dipause saat out-of-view atau document hidden.
- Error dan success state memiliki live region.

### 21.4 Database

- Health check 200 saat database terkoneksi.
- Health check 503 saat database tidak tersedia.
- Contact insert tidak terjadi bila honeypot terisi.
- Schema migration dapat dijalankan untuk development dan production target.

## 22. Analytics and Measurement

Baseline saat ini belum memiliki analytics instrumentasi produk yang terdokumentasi. Backlog pengukuran direkomendasikan:

- Page views dan unique visitors.
- CTA clicks:
  - Start a conversation.
  - WhatsApp.
  - Service detail.
  - Work detail.
  - Journal article.
- Inquiry submissions dan conversion rate.
- Service interest distribution.
- Form completion vs validation failure.
- Search/filter use pada journal.
- Scroll depth pada homepage.
- Video start, completion, dan play/pause.
- CMS save success dan media upload success.

Setiap analytics baru harus menghormati privacy notice dan tidak menyimpan PII tanpa dasar yang jelas.

## 23. Acceptance Criteria

Website dianggap memenuhi baseline ketika:

1. Semua route yang tercantum pada informasi arsitektur dapat diakses.
2. Homepage menampilkan hero, service, work, why, process, dan journal.
3. Empat service page dapat dinavigasi dari menu dan service cards.
4. Work dan journal memiliki index serta detail page.
5. Contact form validasi, menyimpan inquiry, dan menghasilkan WhatsApp handoff.
6. Tidak ada inquiry valid tersimpan tanpa privacy consent.
7. Honeypot submission tidak masuk database.
8. Admin dapat login, mengelola konten, dan melihat inbox.
9. CMS protected routes menolak user tidak terautentikasi.
10. Upload media hanya menerima format yang didukung dan maksimum 100 MB.
11. Database health endpoint mencerminkan keadaan PostgreSQL.
12. Mobile menu, skip link, form errors, dan icon labels dapat dioperasikan dengan keyboard.
13. Reduced-motion menghentikan animasi non-esensial.
14. Build production dan development dapat dijalankan.
15. Default data tetap tersedia bila CMS belum memiliki override.

## 24. Risks and Mitigations

| Risiko | Dampak | Mitigasi |
|---|---|---|
| CMS media eksternal mati | Broken portfolio or homepage | Gunakan poster lokal, validasi media, fallback image |
| Lisensi Mixkit berubah | Risiko legal | Tinjau lisensi dan ganti dengan aset berlisensi owned media |
| Inquiry spam | Inbox bising | Honeypot, rate limit, serta verifikasi lanjutan |
| Secret environment hilang | Admin tidak bisa login | Validasi startup/environment dan dokumentasi runbook |
| Database tidak tersedia | Inquiry dan CMS gagal | Health endpoint, retry UI, dan backup PostgreSQL |
| `public/uploads` hilang | Media CMS hilang | Backup directory bersama database |
| Content concept dianggap work klien | Klaim bisnis keliru | Tanda concept project dan copy transparan |
| Cookie cookie_secure di development | Login sulit | Secure hanya production |
| Custom CMS page belum lengkap | Informasi atau 404 | Pertahankan noindex sampai page renderer lengkap |
| Social logos tidak tersedia | Social proof tidak representatif | Jangan membuatkan atau mempublikasikan klaim tanpa izin |

## 25. Backlog Rekomendasi

Prioritas tinggi:

1. Tambahkan sitemap, canonical, dan JSON-LD structured data.
2. Lengkapi custom CMS page renderer dengan section rendering.
3. Tambahkan email notification untuk inquiry baru.
4. Tambahkan status dan assignment inquiry.
5. Tambahkan export inquiry CSV.
6. Tambahkan analytics/privacy-consistent event tracking.
7. Ganti placeholder project dengan real approved case studies.
8. Tambahkan real logos Trusted By bila tersedia.
9. Verifikasi dan tambahkan real social profile URLs.

Prioritas menengah:

1. Admin role and least privilege.
2. Media search dan folder/tag organization.
3. Image resize dan optimization pipeline.
4. Scheduled publishing untuk page atau articles.
5. CMS revision history.
6. Content preview yang lebih lengkap.
7. Newsletter or resource download.
8. Automated uptime monitor.

Prioritas rendah:

1. Multilingual content.
2. Region-specific landing pages.
3. Saved lead qualification data.
4. Referral atau campaign attribution.
5. Integrasi CRM dan invoicing.

## 26. Kriteria Konten

- Bahasa harus jelas, direct, dan strategi-led.
- Hindari buzzword tanpa arti.
- Setiap CTA harus jelas tentang tindakan berikutnya.
- Semua benefit harus dihubungkan dengan audience atau tujuan bisnis.
- Concept project wajib disebut sebagai concept work.
- Hindari klaim klien, revenue, atau hasil yang tidak dapat diverifikasi.
- Copy harga harus konsisten antara CMS, package page, dan FAQ.
- Semua media harus memiliki license atau permission.
- Social link dan contact detail harus diverifikasi sebelum dipublikasikan.

## 27. Ownership dan Operasional

- **Product owner:** CREVORA.
- **Engineering:** repository maintainers.
- **Content:** CREVORA team melalui CMS.
- **SEO:** CREVORA marketing/content owner.
- **Media:** CREVORA dengan approval lisensi.
- **Database:** VPS/hosting administrator.
- **Backup:** VPS/hosting administrator.
- **Security credential:** owner yang memiliki akses process environment.

## 28. Lampiran: Struktur Relevan

Komponen dan area repository utama:

- [src/routes/](/C:/Users/Edu%20Juanda%20Pratama/Downloads/creave/src/routes)
- [src/components/home-bold.tsx](/C:/Users/Edu%20Juanda%20Pratama/Downloads/creave/src/components/home-bold.tsx)
- [src/components/studio-shell.tsx](/C:/Users/Edu%20Juanda%20Pratama/Downloads/creave/src/components/studio-shell.tsx)
- [src/components/cms-admin/](/C:/Users/Edu%20Juanda%20Pratama/Downloads/creave/src/components/cms-admin)
- [src/lib/studio-content.ts](/C:/Users/Edu%20Juanda%20Pratama/Downloads/creave/src/lib/studio-content.ts)
- [src/lib/cms-page-defaults.ts](/C:/Users/Edu%20Juanda%20Pratama/Downloads/creave/src/lib/cms-page-defaults.ts)
- [server/index.ts](/C:/Users/Edu%20Juanda%20Pratama/Downloads/creave/server/index.ts)
- [server/cms.ts](/C:/Users/Edu%20Juanda%20Pratama/Downloads/creave/server/cms.ts)
- [server/auth.ts](/C:/Users/Edu%20Juanda%20Pratama/Downloads/creave/server/auth.ts)
- [server/media.ts](/C:/Users/Edu%20Juanda%20Pratama/Downloads/creave/server/media.ts)
- [server/schema.sql](/C:/Users/Edu%20Juanda%20Pratama/Downloads/creave/server/schema.sql)

