# HANDOFF.md — Aqua Life 3D · Abyss Arena (One-Shot Autonomous)

> Cập nhật: 2026-12-30 | Repo: https://github.com/laho8642-prog/Aqua-test | Live: https://laho8642-prog.github.io/Aqua-test/
> Commit xác minh trên `main`: `3f39049` (`v31.3.1`). `v31.3.2` (PoC Ult Red Barito) đã xác nhận chạy trên máy thật.
> Tài liệu này thay thế mọi bản HANDOFF trước đó.

## 0. TL;DR & Danh sách CẤM LÀM (Đọc đầu tiên)
- **Chế độ làm việc: ONE-SHOT AUTONOMOUS.** Người dùng chỉ có **1 lượt gửi mỗi 24h**. **CẤM dừng lại hỏi xác nhận, CẤM chờ duyệt, CẤM chỉ trả lời kế hoạch.** Hãy tự đọc repo/đoạn code, tự chốt giả định an toàn nhất, và **xuất ngay file/code chạy được hoàn chỉnh trong chính lượt trả lời này**.
- **Mục tiêu hiện tại (Bước 3 — v31.4):** **Playable Predator Roster Expansion** — mở rộng **dàn cá săn mồi chơi được** theo kiến trúc **Creature-Collection (Pokémon-like)** (hệ, vai trò, nội tại, moveset, morph), **Dual-Axis Bio-Grounded Rarity** (độ hiếm loài tự nhiên × biến thể đột biến sắc tố), và **Barito-Parity Procedural 3D Pipeline** (PBR canvas, Sobel normal map, mắt/lỗ mũi đa lớp, vây tách tia, multi-segment spine rig, shared texture cache).
- **Ngoài phạm vi / ĐÃ HỦY (KHÔNG làm, KHÔNG đề xuất lại):**
  1. **KHÔNG thêm enemy/mob fodder (cá phụ làm quái)** — chỉ làm cá săn mồi chơi được.
  2. **KHÔNG remaster, tối ưu hay rerender riêng cho cá sấu hỏa tiễn** (đã bỏ hẳn).
  3. **KHÔNG làm tiếp Tuyệt Kỹ Yellow Sentarum (`v31.3.3`) hay mẫu VFX 6 hệ (`2.3.1c`)** — đã chốt dừng ở PoC Red Barito (`v31.3.2`).
  4. **KHÔNG làm Parry (2.1) và Timing Ring (2.2)** (ADR-4).

## 1. Quy tắc thực thi 1 lượt & Hybrid Output (Tối ưu cho điện thoại)
- **Ngôn ngữ:** tiếng Việt, thuật ngữ chuyên môn gọn gàng, đi thẳng vào kết quả.
- **Lấy code chuẩn:** nếu có terminal/git thì `git clone https://github.com/laho8642-prog/Aqua-test.git` (không fetch nguyên `index.html` qua web vì dễ bị cắt). Nếu không có terminal, chỉ dùng code người dùng dán kèm; nếu thiếu đoạn hook nào, hãy **thiết kế sidecar phòng thủ (feature-detect, fallback an toàn)** thay vì đứng lại hỏi.
- **Xuất code ngay trong 1 lượt:**
  - **File sidecar mới & `sw.js`:** xuất **trọn file hoàn chỉnh**, chạy được ngay, không pseudocode, không cắt bớt. Ghi rõ tên gốc cần đặt khi upload GitHub.
  - **Sửa `index.html`:** chỉ ghi dạng **`Tìm đoạn cũ → Thay bằng đoạn mới`** (vá tối thiểu `<15 dòng`, cấm viết lại toàn bộ file ~529 KB).
- **Tên file tải về trên điện thoại:** nếu công cụ gắn hậu tố `*-claude-org`, nhắc người dùng tìm theo chữ **`claude`** trong thư mục `Download` và **đổi lại đúng tên gốc** khi upload GitHub.
- **Cloudflare beacon:** `index.html` tải từ web từng bị chèn `<script type="module" … static.cloudflareinsights.com>` (commit `3f39049`). Không đưa dòng này vào bản gửi đi; nhắc xóa nếu thấy.
- **Báo cáo cuối lượt (tối đa 5–8 dòng):** liệt kê (1) file đã tạo/sửa, (2) giả định tự chốt (trùng loài, hệ, rarity), (3) danh sách việc để người dùng test trên điện thoại.

## 2. Repo Map (`main` = `3f39049`)
| File | Vai trò | `main` (`3f39049`) | Ghi chú |
|---|---|---|---|
| `index.html` (~529 KB, 10.956 dòng) | Toàn bộ game (`10-data`, `20-core`, `30-net`, `40-audio`, `50-rpg`, `55-battle`, `60-models`, `65-arena`, `70-ui`, `80-main`) | Nạp `ult?v=31.3.1` + dính beacon | Thừa 1 thẻ `</body>` (chưa lỗi) |
| `aqua-v31-roster-cam.js` | Hồ/Kho (`inTank`) + camera `Sau vai` (`window.AquaV31`) | `v31.1` | Chạy ổn; **cấm ghi đè** hook `THREE.Scene.prototype.onBeforeRender` |
| `aqua-v31-hud.js` | Dọn HUD trận (`window.AquaHUD.debug()`, tắt `?hud=0`) | `v31.2.2` | `v31.2.1` xác nhận ảnh |
| `aqua-v31-feel.js` | Hit-stop 60–90ms, rung, cut-in, tối viền 30%, Quick-Ult (`window.AquaFeel.debug()`, tắt `?feel=0`, key `aqualife_v31_quickult`) | `v31.3` | Ổn |
| `aqua-v31-ult.js` | PoC Tuyệt Kỹ Red Barito (`window.AquaUlt.debug()`, tắt `?ult=0`) | `v31.3.1` (262 dòng) | Giữ `v31.3.2` (chạy thật); gỡ `note()` tạm khi tiện đợt ADR-3. Bỏ qua `v31.3.3` |
| `aqua-v31-roster-pack.js` *(tạo mới)* | Sidecar loài săn mồi mới + rarity sinh học + builder Rig A–D chuẩn Barito (tắt `?pack=0`) | Chưa có | **Tạo mới ở Bước 3** |
| `sw.js` | Service Worker (HTML network-first, JS cache-first) | `VERSION='aqualife-v31-3-1'` | Đồng bộ `VERSION` & `SHELL` (ADR-3) |
| `three.min.js` | Three.js r128 offline fallback | Giữ | Không cần đọc |
| `src-50-rpg.js` | Bản nguồn rời `50-rpg` | **`index.html` KHÔNG nạp** | Sửa ở đây vô tác dụng |
| `aqua-test-v30.html` | Bản đóng băng rollback | Giữ | **Cấm sửa/xóa** |
| `manifest.webmanifest`, `icon.svg` | PWA | Giữ | Giữ nguyên |

Thứ tự nạp cuối `index.html`: `roster-cam?v=31.1` → `hud?v=31.2.2` → `feel?v=31.3` → `ult?v=31.3.1` → *(thêm)* `roster-pack?v=31.4.0`.

## 3. ADR, Bất biến & Kỹ thuật
- **ADR-1 Sidecar IIFE:** code mới nằm trong `aqua-*.js`. Chỉ vá `<15 dòng` export trong `index.html` nếu thực sự bắt buộc để móc `SPECIES_DB` / `SKILLS_DB` / model builder.
- **ADR-2 Online-first:** Three.js r128 từ cdnjs, dự phòng `./three.min.js`.
- **ADR-3 Cache-Busting đồng bộ 3 điểm:** đổi/thêm file JS phải đổi cùng lúc `?v=` trong `index.html`, mục tương ứng trong `SHELL` của `sw.js`, và `VERSION` của `sw.js`.
- **ADR-4 / ADR-5:** Parry & Timing Ring đã bỏ. PoC Ult dừng ở Red Barito (`barito_ult`).
- **ADR-6 Roster & Barito-Parity:** chỉ thêm cá săn mồi chơi được; rarity/cơ chế bám sinh học; model mới đạt chuẩn Red Barito (giải phẫu riêng, PBR procedural canvas, Sobel normal map, mắt/lỗ mũi đa lớp, vây tách tia, multi-segment spine kinematics, texture cache dùng chung).
- **Bất biến:** save key `aquaLife3d_v1` + backups (`_backup`, `_pre_v31`, `_preimport`), chỉ thêm trường mặc định nếu tăng `schemaVersion`; Blindbox **45 xu**; cấm khôi phục `#sellFish`; giữ `#displayFish`, Phòng trưng bày, `#titleOverlay`, `#onboardOverlay`, `FISH_MOTION_CONFIG`, Sandbox cách ly; giữ Red Barito & Yellow Sentarum; không API key/asset trả phí/quảng cáo ép/Cloudflare beacon.
- **Three.js r128 / iOS Safari:** cấm `CapsuleGeometry`, `outputColorSpace`, `SRGBColorSpace`; shader GLSL ES 1.00; `dt <= 0.05`; dừng khi `document.hidden`; `dispose()` tài nguyên tạm; tạo material riêng cho từng mảnh (không giả định `clone()`).
- **UI & Hiệu năng:** nút ≥ 40px, `safe-area-inset`, dọc 360–430px; hạt max `80/180/360`; không spam `PointLight`; Web Audio (0 MP3). Tham chiếu FPS v22: 35–48 FPS ở mức Cao/Điện ảnh.
- **Móc & CSS:** `AQ.arena.play/frame/close` bọc được (`act, damage, heal, shield, tough, break, cutin, telegraph, phase, summon, down, end`). Lấy scene trận từ `v.holder.parent` (`arena.add`), không hook đè `onBeforeRender`. Tiền tố CSS riêng (`aqh-`, `aqf-`, `aqu-`, `aqp-`), tránh `.act`. `.ar-num` là node dùng lại (`MutationObserver` bỏ lỡ).

## 4. Hiện trạng dữ liệu & Thang độ hiếm
- **Quy mô nền (đối chiếu trong `10-data`):** 16 loài (12 thường + 4 boss), 6 hệ, 39 skill, 13 nội tại, 10 Nature, 20 ải, 4 biome, 4 boss, 3 mồi, 12 thành tựu, hồ tối đa `4/5/6` cá theo tier.
- **Thang độ hiếm hiện hữu (5 bậc Blindbox 45 xu — cấm tự đảo ngược):** `Common` (~46%) · `Rare` (~28%) · `Ultra` (~14%) · `Super` (~8%) · `Mythic` (~4%, gồm biến thể `Platinum`, `Bloodgold`, `Albino`). Lưu ý **`Ultra` (14%) dễ ra hơn `Super` (8%)**.
- **Thiết kế Dual-Axis cho loài mới:** giữ tương thích 5 bậc Blindbox + save `aquaLife3d_v1`, bổ sung trường cộng thêm *(1) độ hiếm loài sinh học* × *(2) biến thể/đột biến sắc tố*.

## 5. Danh sách cá săn mồi mới (10 nhóm / 12 mục — KHÔNG thêm quái)
| # | Tên người dùng gọi | Nhóm Rig | Ghi chú sinh học |
|---|---|---|---|
| 1 | Cá lóc nữ hoàng | Rig A (*Channa*) | Kiểm tra trùng `SPECIES_DB` |
| 2 | Cá lóc vây xanh | Rig A (*Channa*) | Kiểm tra trùng *Channa andrao* |
| 3 | Pháo hoa đốm vàng | Rig A (*Channa*) | Kiểm tra trùng *pháo hoa*/*aurantimaculata* |
| 4 | Bengal **Lửa** | Rig A (*Channa*) | Morph hoặc loài riêng; ánh xạ vào 6 hệ hiện có |
| 5 | Bengal **Băng** | Rig A (*Channa*) | Morph/loài đối cực (kiểm soát/làm chậm) |
| 6 | Cá lóc hoàng đế | Rig A (*Channa*) | Chốt hình thái/kích thước chuẩn |
| 7 | Cá cửu sừng **Albino** | Rig A (*Polypterus*) | Morph mất melanin hoặc entry riêng |
| 8 | Cá cửu sừng **Hoàng đế** | Rig A (*Polypterus*) | Sọc đậm, vây lưng chẻ, hiếm cao |
| 9 | Cá hải tượng long | Rig B (Cổ Long) | Vảy giáp collagen dày, khổng lồ, khó Break |
| 10 | Cá hồng vĩ | Rig D (Amazon/Da trơn) | Hàm rộng, râu dài, đuôi đỏ, áp chế đáy |
| 11 | Cá trê | Rig D (Da trơn) | Thở phụ, bám trụ HP thấp |
| 12 | Cá chình điện | Rig C (Chình điện) | Cơ quan phát điện, phá Toughness/choáng |

## 6. Lộ trình thực thi nhanh (mỗi lượt xuất 1 gói chạy được)
- **Lượt 1 (HIỆN TẠI — Bước 3.1 + 3.2 lô 1):** Tự audit `10-data`/`60-models` → tạo **`aqua-v31-roster-pack.js`** gồm **khung dữ liệu Dual-Axis Rarity cho cả 12 mục** (ánh xạ vào 6 hệ thật, tự tránh trùng `sid`) + **helper Barito-parity dùng chung** (PBR canvas, Sobel normal map, texture cache, spine rig) + **model 3D & skill hoàn chỉnh cho lô 1 Rig A (3 loài: Nữ hoàng, Vây xanh, Pháo hoa đốm vàng)** + cập nhật đồng bộ `index.html` (diff `<15 dòng`, xóa beacon nếu thấy) và `sw.js` (ADR-3).
- **Lượt 2 (Bước 3.2 lô 2):** Thêm tiếp Rig A (*Bengal Lửa, Bengal Băng, Hoàng đế, Cửu sừng Albino, Cửu sừng Hoàng đế*).
- **Lượt 3 (Bước 3.3):** Thêm Rig B/C/D (*Hải tượng long, Hồng vĩ, Cá trê, Chình điện*).
- **Sau đó:** SFX Web Audio (`2.4`) → Banner/pity, Gym, Ghost PvP Base64 (`v31.5`).

## 7. DoD & Nợ kiểm thử
- **DoD bắt buộc trước khi giao:** `node --check` đạt (nếu có môi trường) · 0 lỗi console · vào trận và thoát Về hồ được · tốc độ game về bình thường · save `aquaLife3d_v1` cũ nạp được · ADR-3 đủ 3 chỗ (`?v=`, `SHELL`, `VERSION`).
- **Nợ phụ (gỡ dần khi tiện):** gỡ `note()` trong `aqua-v31-ult.js`; thử Boss & góc `Sau vai` trên HUD `v31.2.2`; kiểm lỗi che tên Boss ải 1-5 & cắt tên chiêu mép trái; kiểm `inTank:false` & Sandbox cách ly; đo FPS máy thật; xác nhận iOS.