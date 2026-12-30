# HANDOFF.md — Aqua Life 3D · Abyss Arena (Cold-Start · Final Merged)

> Cập nhật: 2026-12-30 | Repo: https://github.com/laho8642-prog/Aqua-test | Live: https://laho8642-prog.github.io/Aqua-test/
> Commit xác minh trên `main`: `3f39049` (`v31.3.1`). `v31.3.2` (PoC Ult Red Barito) đã xác nhận chạy trên máy thật.
> Tài liệu này thay thế mọi bản HANDOFF trước đó.

## 0. TL;DR & Danh sách CẤM LÀM (Đọc đầu tiên)
- **Mục tiêu duy nhất hiện tại (Bước 3 — v31.4):** **Playable Predator Roster Expansion** — mở rộng **dàn cá săn mồi chơi được** theo kiến trúc **Creature-Collection (Pokémon-like)** (hệ, vai trò, nội tại, moveset, morph), **Dual-Axis Bio-Grounded Rarity** (độ hiếm loài tự nhiên × biến thể đột biến sắc tố), và **Barito-Parity Procedural 3D Pipeline** (PBR canvas, Sobel normal map, mắt/lỗ mũi đa lớp, vây tách tia, multi-segment spine rig, shared texture cache).
- **Ngoài phạm vi / ĐÃ HỦY (KHÔNG làm, KHÔNG đề xuất lại):**
  1. **KHÔNG thêm enemy/mob fodder (cá phụ làm quái)** — chỉ làm cá săn mồi chơi được.
  2. **KHÔNG remaster, tối ưu hay rerender riêng cho cá sấu hỏa tiễn** (người dùng đã bỏ hẳn khỏi cả backlog).
  3. **KHÔNG làm tiếp Tuyệt Kỹ Yellow Sentarum (`v31.3.3`) hay mẫu VFX 6 hệ (`2.3.1c`)** — đã chốt dừng ở PoC Red Barito (`v31.3.2`).
  4. **KHÔNG làm Parry (2.1) và Timing Ring (2.2)** (ADR-4).

## 1. Quy tắc làm việc & Hybrid Output Policy (Tối ưu cho `arena.ai` / điện thoại)
- **Ngôn ngữ & phân rã:** trả lời bằng **tiếng Việt**; diễn đạt yêu cầu người dùng bằng **thuật ngữ chuyên môn**, luôn **đánh giá phạm vi có quá rộng không** và chia nhỏ vừa 1 phiên.
- **Lấy code chuẩn, chống cắt đoạn:**
  - Nếu có terminal/git: `git clone https://github.com/laho8642-prog/Aqua-test.git`. Không fetch nguyên `index.html` qua web vì dễ bị cắt giữa chừng.
  - Nếu là chat web không tải file / giới hạn token (`arena.ai`): **cấm** bắt dán nguyên `index.html` (~529 KB, 10.956 dòng) và **cấm** đoán code chưa thấy. Chỉ làm việc dựa trên `HANDOFF.md` + đúng đoạn trích nhỏ người dùng gửi.
- **Cổng duyệt trước khi code (Turn-1 Gate — bắt buộc):** (1) nêu tên file/đoạn code đã nhận (dòng đầu/cuối hoặc tên hàm/`sid` đọc được), (2) rà trùng lặp & điểm lộ hook, (3) đánh giá phạm vi và đề xuất nấc nhỏ cho phiên — **chờ người dùng duyệt rồi mới xuất code**.
- **Chính sách xuất code lai (Hybrid Output):**
  - Sửa `index.html`: chỉ dùng dạng **`Tìm đoạn cũ → Thay bằng đoạn mới`** (vá tối thiểu, tuyệt đối không viết lại cả file).
  - Tạo sidecar mới, cập nhật `sw.js` nhỏ, hoặc sửa file JS bị lỗi cấu trúc/chắp vá: **xuất trọn file hoàn chỉnh**, không bắt người dùng trên điện thoại tự ghép thủ công.
- **Quy tắc đặt tên file tải về trên điện thoại:** người dùng không tự tìm được file nếu không chỉ đúng tên; nếu công cụ xuất file có hậu tố `*-claude-org`, phải dặn tìm theo chữ **`claude`** trong thư mục `Download` và **ghi rõ tên gốc bắt buộc đổi lại khi upload GitHub**.
- **Cloudflare beacon:** `index.html` tải từ web từng bị chèn `<script type="module" … static.cloudflareinsights.com>` (đã thấy ở commit `3f39049`). Không đưa dòng này vào bản gửi đi; luôn kiểm và nhắc xóa nếu thấy.

## 2. Repo Map (Phân tách `main` vs Mục tiêu)
| File | Vai trò | Trên `main` (`3f39049`) | Trạng thái / Ghi chú |
|---|---|---|---|
| `index.html` (~529 KB, 10.956 dòng) | Toàn bộ game. Module nội tuyến: `10-data`, `20-core`, `30-net`, `40-audio`, `50-rpg`, `55-battle`, `60-models`, `65-arena`, `70-ui`, `80-main` | Nạp `ult?v=31.3.1` + dính Cloudflare beacon | Không viết lại toàn file; thừa 1 thẻ `</body>` (lỗi #4, chưa gây lỗi) |
| `aqua-v31-roster-cam.js` | Sidecar Hồ/Kho (`inTank`) + camera `Sau vai` (`window.AquaV31`) | `v31.1` | Chạy ổn live; **cấm ghi đè** hook `THREE.Scene.prototype.onBeforeRender` của file này |
| `aqua-v31-hud.js` | Sidecar dọn HUD trận (`window.AquaHUD.debug()`, tắt: `?hud=0`) | `v31.2.2` | `v31.2.1` xác nhận ảnh chụp; Boss & OTS trên `v31.2.2` chưa xác nhận |
| `aqua-v31-feel.js` | Sidecar hit-stop 60–90ms, rung, cut-in, tối viền 30%, Quick-Ult (`window.AquaFeel.debug()`, tắt: `?feel=0`, key `aqualife_v31_quickult`) | `v31.3` | Người dùng đánh giá ổn |
| `aqua-v31-ult.js` | Sidecar PoC Tuyệt Kỹ (`window.AquaUlt.debug()`, tắt: `?ult=0`) | `v31.3.1` (262 dòng, không hiện rồng) | Chốt giữ `v31.3.2` (Red Barito đã chạy thật); còn `note()` tạm — chỉ gỡ khi đụng đợt ADR-3 kế tiếp. (`v31.3.3` Sentarum **đã hủy/tạm hoãn**, chưa upload) |
| `aqua-v31-roster-pack.js` *(dự kiến)* | Sidecar loài mới + rarity sinh học + builder Rig A–D chuẩn Barito (tắt dự kiến: `?pack=0`) | Chưa tồn tại | Chốt tên & cơ chế hook sau **Bước 3.0 Hook Audit Gate** |
| `sw.js` | Service Worker (HTML: network-first, JS: cache-first) | `VERSION='aqualife-v31-3-1'`, `SHELL` có `ult.js?v=31.3.1` | Đồng bộ `VERSION` & `SHELL` mỗi khi thêm/sửa JS (ADR-3) |
| `three.min.js` | Three.js r128 dự phòng offline | Giữ nguyên | Không cần đọc |
| `src-50-rpg.js` | Bản nguồn rời của `50-rpg` | **`index.html` KHÔNG nạp file này** | Sửa ở đây hoàn toàn không có tác dụng |
| `aqua-test-v30.html` | Bản đóng băng rollback | Giữ nguyên | **Cấm sửa/xóa** |
| `manifest.webmanifest`, `icon.svg` | PWA | Giữ nguyên | Giữ nguyên |
| `HANDOFF.md` | Tài liệu bàn giao | Trên repo có thể viết hoa `HANDOFF.MD` | Cập nhật bằng bản này |

Thứ tự nạp cuối `index.html` trên `main`: `roster-cam?v=31.1` → `hud?v=31.2.2` → `feel?v=31.3` → `ult?v=31.3.1`.

## 3. ADR, Bất biến & Ràng buộc kỹ thuật
### Quyết định kiến trúc (ADR)
- **ADR-1 Sidecar IIFE + Hook Audit Gate:** code mới nằm trong `aqua-*.js`, không viết lại `index.html`. **Ngoại lệ duy nhất:** nếu Bước 3.0 chứng minh `SPECIES_DB` / `SKILLS_DB` / model builder bị khóa kín trong closure, chỉ xin phép vá tối thiểu (`<10 dòng` export) sau khi người dùng duyệt.
- **ADR-2 Online-first:** Three.js r128 từ cdnjs, dự phòng `./three.min.js`.
- **ADR-3 Cache-Busting đồng bộ 3 điểm:** đổi/thêm bất kỳ file JS nào phải đổi cùng lúc: `?v=` trong `index.html`, mục tương ứng trong `SHELL` của `sw.js`, và `VERSION` của `sw.js` (từng bị lỗi máy giữ mãi bản cũ do quên đổi `?v=`).
- **ADR-4 Tính năng đã bỏ:** Parry (2.1) và Timing Ring (2.2). Không làm, không đề xuất lại.
- **ADR-5 Bảo toàn PoC Tuyệt Kỹ (`aqua-v31-ult.js`):** giữ bảng `ULT` dạng `{ build, anim, label }` (hook `cutin`, `arena.add`, `arena.frame`, `arena.play`; loài chưa có mục trả `false` để chạy như cũ). Chỉ giữ **Red Barito** (`barito_ult`); không mở rộng thêm nếu người dùng chưa yêu cầu.
- **ADR-6 Roster & Barito-Parity Standard:** chỉ thêm cá săn mồi chơi được; độ hiếm/cơ chế bám sinh học; model mới bắt buộc đạt chuẩn Red Barito (giải phẫu riêng, PBR procedural canvas, Sobel normal map, mắt/lỗ mũi đa lớp, vây tách tia, multi-segment spine kinematics khớp contract thật trong `60-models`, texture cache dùng chung).

### Bất biến (không được phá)
- Save key `aquaLife3d_v1`; giữ toàn bộ backup (`_backup`, `_pre_v31`, `_preimport`). Chỉ thêm trường mặc định khi tăng `schemaVersion`; save cũ phải nạp được.
- Blindbox giá **45 xu**. Không khôi phục `#sellFish`.
- Giữ `#displayFish`, Phòng trưng bày, `#titleOverlay`, `#onboardOverlay`, `FISH_MOTION_CONFIG`.
- Sandbox cách ly hoàn toàn với hồ thật.
- Giữ Red Barito, Yellow Sentarum; mỗi cá có não, model và dữ liệu riêng.
- Phong cách thư giãn, không trẻ con; không API key, dịch vụ/asset trả phí, quảng cáo ép hay Cloudflare beacon.
- Code hoàn chỉnh, không pseudocode, không làm mất tính năng đang chạy.

### Kỹ thuật, WebGL & Bẫy đã gặp
- **Three.js r128 / iOS Safari:** cấm `CapsuleGeometry`, `outputColorSpace`, `SRGBColorSpace`; shader GLSL ES 1.00. `dt <= 0.05`; dừng khi `document.hidden`; `dispose()` geometry/material/texture tạm. Trong sidecar: tạo material riêng cho từng đối tượng (`mat()` cho từng mảnh; không kỳ vọng `clone()` trên material cũ).
- **UI & Hiệu năng:** nút chạm ≥ 40px; `safe-area-inset`; ưu tiên màn dọc 360–430px; hạt tối đa theo tier `80 / 180 / 360`; không spam `PointLight`; âm thanh Web Audio (không MP3). Tham chiếu máy thật (bản v22 cũ đạt 35–48 FPS ở mức Cao/Điện ảnh) — model mới không được kéo tụt rõ rệt.
- **Điểm móc & Bẫy DOM:** `AQ.arena.play(events, battle)`, `AQ.arena.frame(rawDt)`, `AQ.arena.close()` bọc được từ sidecar (`events`: `act, damage, heal, shield, tough, break, cutin, telegraph, phase, summon, down, end`). Scene trận không lộ qua `AQ.arena`; lấy `v.holder.parent` từ `views` (`arena.add`), không hook đè `onBeforeRender` (ở `v31.3.1` cách hook scene khiến rồng không hiện — chưa chắc 100% nguyên nhân là hook nhưng chuyển sang `v.holder.parent` thì `v31.3.2` chạy được). CSS sidecar phải có tiền tố riêng (`aqh-`, `aqf-`, `aqu-`, `aqp-`) vì `.act` từng trùng nút đánh gây ô tối giữa màn hình. `.ar-num` là node dùng lại (`MutationObserver` bỏ lỡ).
- **Kinh nghiệm vòng sửa:** trước đây sửa nhiều lượt hay bị thiếu đoạn cuối; khi có môi trường lệnh bắt buộc `node --check` và mở rà đủ các mục mới thêm; nếu file sidecar nhỏ lỗi cấu trúc thì viết lại trọn file thay vì vá chắp.
- **Skill mẫu đã biết:** Red Barito `barito_ult` (Long Ngư Cuồng Nộ: `ult`, `enemy`, `0.95`, 5 đòn); Yellow Sentarum hệ `light` (`tail_slap`, `sun_ripple`, `sun_ult`: `ult`, `enemies`, mult `2.0`, fx `advance`; trong `ULT` hiện còn `GENERIC = animLight`).

## 4. Hiện trạng dữ liệu, Feature Spec rút gọn & Thang độ hiếm
- **Quy mô dữ liệu theo tài liệu cũ (chưa đối chiếu trực tiếp `10-data` lần này):** 16 loài (12 thường + 4 boss), 6 hệ, 39 skill, 13 nội tại, 10 Nature, 20 ải, 4 biome, 4 boss (`scale 1.4–1.8x` chưa đối chiếu), 3 loại mồi, 12 thành tựu, hồ tối đa `4/5/6` cá theo tier.
- **Trạng thái tính năng cốt lõi:**
  - `✅` `inTank` (hồ luôn còn ≥1 cá) · OTS cam · Cut-in/hit-stop/rung/tối viền/Quick-Ult · Thủy Long Red Barito (PoC) · 3 chiêu + 1 nội tại, Shared SP (5), năng lượng 0–100 · Toughness/Break, telegraph, Boss 2 pha · Manual/Auto/tốc độ · Blindbox 45 xu · 4 biome · Phòng trưng bày, Skin, Sandbox, Cổ vật · Tháp thử thách · Thu phục (<30% HP/Break), AquaDex, Photo Mode, 2 tiền tệ (Xu Hồ/Ngọc), `SAVE_UI` xuất/nhập.
  - `🟡` Care-to-Combat (stress/đói/màu/trưởng thành → buff, cần đối chiếu công thức) · Phân tầng Hero/Minion · `SPECIES_DB`/`SKILLS_DB`/texture cache · Rig A (*Channa*/Cửu sừng: Barito, Sentarum, *andrao*, *aurantimaculata*, pháo hoa, *barca*, *Polypterus*), Rig B (Cổ Long: Ngân/Huyết/Kim Long, Hải Tượng), Rig C (Chình điện), Rig D (Amazon: Piranha, Payara, Peacock Bass, Hồng vĩ), Rig E (Cá đuối — mở rộng) · 4 vai trò (`Càn Lướt / Tốc Kích / Áp Chế / Hào Quang`) & Skin (`platinum`, `bloodgold`, `Super/Ultra/Mythic`).
  - `⬜` Banner xoay 3 chủ đề, pity 30/40, mảnh boss 30–50, đột biến nuôi dưỡng · Hội quán (Gym) · Ghost PvP Base64 (không server) · SFX Web Audio (`2.4`).
  - `❌ / ⏸️` Parry, Timing Ring (`❌`) · Cá sấu hỏa tiễn rerender (`❌ đã hủy`) · Sentarum Ult `v31.3.3` & 6 hệ `2.3.1c` (`⏸️`).
- **Thang độ hiếm hiện hữu (từ lịch sử dự án — CHƯA xác minh hằng số thật trong `10-data`):**
  - 5 bậc gắn với Blindbox (45 xu): `Common` (~46%) · `Rare` (~28%) · `Ultra` (~14%) · `Super` (~8%) · `Mythic` (~4%, gồm biến thể `Platinum`, `Bloodgold`, `Albino`).
  - **Cảnh báo:** **`Ultra` (14%) dễ ra hơn `Super` (8%)** — **cấm tự đảo ngược** khi chưa hỏi người dùng.
  - **Hướng bàn ở Bước 3.1:** tách 2 trục kiểu Pokémon (*Độ hiếm loài sinh học* × *Biến thể/đột biến sắc tố*) nhưng bảo toàn tương thích ngược với 5 bậc Blindbox và save `aquaLife3d_v1`.
- **Ý tưởng hồ nuôi còn mở (chưa ưu tiên):** cây thủy sinh mềm chỉnh vị trí; chỗ trốn hợp lý cho cá 20–40cm; chuyển động/giải phẫu Red Barito sát thật hơn; chọn bể dọc/ngang; tối đa 5 bể.

## 5. Danh sách cá săn mồi mới (10 nhóm / 12 mục — KHÔNG thêm quái)
| # | Tên người dùng gọi | Nhóm Rig | Ghi chú sinh học & điểm cần đối chiếu ở Bước 3.0 |
|---|---|---|---|
| 1 | Cá lóc nữ hoàng | Rig A (*Channa*) | Kiểm tra trùng `SPECIES_DB` (tên thương mại VN dễ nhầm dòng) |
| 2 | Cá lóc vây xanh | Rig A (*Channa*) | Kiểm tra trùng *Channa andrao* nếu đã có |
| 3 | Pháo hoa đốm vàng | Rig A (*Channa*) | Kiểm tra trùng *pháo hoa* / *aurantimaculata* & chốt màu đốm |
| 4 | Bengal **Lửa** | Rig A (*Channa*) | Chốt tách loài hay morph đối cực; ánh xạ vào 6 hệ hiện có |
| 5 | Bengal **Băng** | Rig A (*Channa*) | Như trên (kiểm soát/làm chậm đối lập Lửa bộc phát) |
| 6 | Cá lóc hoàng đế | Rig A (*Channa*) | Chốt hình thái/kích thước chuẩn (tránh nhầm dòng VN) |
| 7 | Cá cửu sừng **Albino** | Rig A (*Polypterus*) | Chốt tách loài hay morph mất melanin của *Polypterus* |
| 8 | Cá cửu sừng **Hoàng đế** | Rig A (*Polypterus*) | Chốt hoa văn sọc, vây lưng chẻ & độ hiếm |
| 9 | Cá hải tượng long | Rig B (Cổ Long) | Vảy giáp collagen dày, khổng lồ — chịu đòn/khó Break |
| 10 | Cá hồng vĩ | Rig D (Amazon/Da trơn) | Hàm rộng, râu dài, đuôi đỏ — săn mồi/áp chế đáy |
| 11 | Cá trê | Rig D (Da trơn) | Chốt dạng thường vs đột biến; thở phụ/bám trụ HP thấp |
| 12 | Cá chình điện | Rig C (Chình điện) | Cơ quan phát điện — tích điện, phá Toughness/choáng |

## 6. Lộ trình chia nhỏ & DoD
**DoD chung mọi bước:** `node --check` đạt · 0 lỗi console · vào trận và thoát Về hồ được · **tốc độ game trở về bình thường** · save cũ `aquaLife3d_v1` nạp được · ADR-3 đồng bộ đủ 3 chỗ · người dùng xác nhận trên điện thoại.

| Bước | Nội dung | Trạng thái |
|---|---|---|
| 0–2.3.1a | v30 baseline · Roster/OTS (`v31.1`) · HUD (`v31.2.2`) · Feel (`v31.3`) · PoC Ult Red Barito (`v31.3.2`) | Đã chốt; nhánh Ult dừng tại đây |
| **3.0 (HIỆN TẠI)** | **Hook Audit + Rà `10-data`/`60-models` + Chốt spec 12 mục** (1 phiên chữ, **chưa viết code 3D**) | **ĐANG LÀM (Ưu tiên số 1)** |
| 3.1 | Chốt bảng Dual-Axis Rarity sinh học + ánh xạ 6 hệ + species vs morph + contract builder | Chờ 3.0 |
| 3.2 | Triển khai **Rig A** (*Channa* + *Polypterus*, **2–3 con/phiên**) tái dùng helper Barito-parity | Chờ 3.1 |
| 3.3 | Triển khai **Rig B → D → C** (Hải tượng long, Hồng vĩ, Cá trê, Chình điện; **1–2 con/phiên**) | Chờ 3.2 |
| 2.4 | SFX Web Audio (0 MP3, có mute) | Tách độc lập làm sau |
| 4 (v31.5) | Banner/pity, mảnh boss, Gym, Ghost PvP Base64 | Chờ |

## 7. Trạng thái kiểm chứng & Nợ kỹ thuật
- **Đã xác minh trên `main` (`3f39049`):** `aqua-v31-ult.js` 262 dòng (`v31.3.1`), `index.html` nạp `ult.js?v=31.3.1` (+ dính Cloudflare beacon), `sw.js` `aqualife-v31-3-1`.
- **Đã xác nhận trên máy thật:** Tuyệt Kỹ Red Barito hiện đúng (`v31.3.2`, lấy `v.holder.parent`); HUD `v31.2.1` (ảnh chụp); `feel` `v31.3` zoom/rung ổn.
- **Lưu trữ (KHÔNG hành động):** bộ `v31.3.3` (Yellow Sentarum) trước đó chỉ qua mô phỏng Node (`made == freed`, `leak 0`, `errors 0`), **chưa upload lên repo** và đã được **tạm hoãn** — đừng nhầm với `main` hoặc file cũ trong Download.
- **Nợ kiểm thử (gom kèm khi tiện đợt ADR-3, không chặn Bước 3.0):**
  1. Chưa thử Boss và góc `Sau vai` trên HUD `v31.2.2`.
  2. Chưa kiểm lại lỗi thấy ở video `v31.1`: cá che tên Boss màn chuẩn bị ải 1-5; chữ tên chiêu cắt mép trái.
  3. Chưa thử: cá `inTank:false` đi trận rồi Về hồ; Sandbox cách ly.
  4. `index.html` thừa 1 thẻ `</body>` (chưa gây lỗi).
  5. FPS máy thật mức đồ họa cao chưa đo lại.
  6. Chưa xác nhận chạy trên iOS (bạn người dùng từng không mở được).
  7. HUD đọc DOM theo phỏng đoán; đổi UI gốc có thể gãy.
  8. `aqua-v31-ult.js` bản chạy được (`v31.3.2`) còn dòng `note()` chẩn đoán giữa màn hình — gỡ cùng đợt ADR-3 kế tiếp (kèm xóa Cloudflare beacon trong `index.html`).
  9. `GENERIC = animLight` trong `ULT` (không ảnh hưởng khi `2.3.1c` tạm hoãn).
  10. Các file cũ tải từ phiên trước mang đuôi `*-claude-org`; nhớ đổi lại đúng tên gốc khi upload và tuân thủ ADR-3.

## 8. Next Action duy nhất (Turn 1 trên `arena.ai`)
**Bước 3.0 — Hook Audit & đối chiếu `10-data` / `60-models` cho 12 mục cá săn mồi mới.**
Người dùng tìm nhanh trong `index.html` bằng từ khóa (không dán cả file) và gửi đúng các cụm dòng quanh:
1. **`SPECIES_DB`**, bảng **hệ/element**, bảng **độ hiếm/`RARITY`** và đoạn **roll Blindbox (45 xu)** trong `10-data`.
2. **Phần đầu + chữ ký hàm dựng Red Barito**, **bảng ánh xạ loài → model builder**, và **chỗ `60-models`/`65-arena` tạo mesh cho hồ & trận đấu** (để kiểm tra biến/hàm có lộ ra `window`/`AQ` không).

**4 việc AI phải trả lời ở Turn 1 (CHƯA xuất code):**
1. Xác nhận chính xác các đoạn đã đọc (tên biến/hàm/`sid`, dòng đầu–cuối).
2. Đối chiếu **12 mục ở Mục 5** với 16 loài sẵn có (chỉ rõ loài nào trùng/gần trùng), liệt kê **6 hệ thật** và **hằng số rarity/Blindbox thật** (so với Mục 4).
3. Kết luận **móc thuần sidecar được hay cần vá `<10 dòng` export** trong `index.html`.
4. Đề xuất **bảng chốt thiết kế sơ bộ 12 mục** (loài vs morph, hệ, vai trò, rarity sinh học, chia lô 2–3 con) để người dùng duyệt trước khi sang Bước 3.1/3.2.