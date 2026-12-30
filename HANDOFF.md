# HANDOFF.md — Aqua Life 3D · Abyss Arena (Cold-Start)

> Cập nhật: 2026-12-30 · Commit xác minh: `94958d0` (nhánh `main`)
> Repo: https://github.com/laho8642-prog/Aqua-test · Live: https://laho8642-prog.github.io/Aqua-test/
> Tài liệu này thay thế bản HANDOFF trước đó.

## 0. Bắt đầu từ đây
1. `git clone https://github.com/laho8642-prog/Aqua-test.git`. Không fetch nguyên `index.html` qua web vì dễ bị cắt giữa chừng.
2. Đọc mục 2 (guardrails), mục 5 (hiện trạng), rồi làm **đúng 1 việc** ở mục 6.
3. Trả lời người dùng bằng tiếng Việt. Diễn đạt yêu cầu bằng thuật ngữ chuyên môn, đánh giá có quá rộng không, đề xuất làm từng phần.
4. File gửi cho người dùng có đuôi `-claude-org`; ghi rõ tên gốc cần đổi lại khi upload.
5. Người dùng sửa và upload bằng điện thoại: ưu tiên gửi file hoàn chỉnh, không bắt tự chèn code.

## 1. Verified Repo Map
| File | Vai trò | Ghi chú |
|---|---|---|
| `index.html` (~529 KB, 10.956 dòng) | Toàn bộ game | Module nội tuyến: `10-data`, `20-core`, `30-net`, `40-audio`, `50-rpg`, `55-battle`, `60-models`, `65-arena`, `70-ui`, `80-main` |
| `aqua-v31-roster-cam.js` (v31.1) | Sidecar Hồ/Kho (`inTank`) + camera `Sau vai` | `window.AquaV31` |
| `aqua-v31-hud.js` (v31.2.2) | Sidecar dọn HUD trận đấu | `window.AquaHUD.debug()`, tắt: `?hud=0` |
| `aqua-v31-feel.js` (v31.3) | Sidecar hit-stop, rung, cut-in, tối viền, Quick-Ult | `window.AquaFeel.debug()`, tắt: `?feel=0` |
| `sw.js` | Service Worker | `VERSION='aqualife-v31-3'`; HTML: network-first, JS: cache-first |
| `three.min.js` | Three.js r128 dự phòng offline | Không cần đọc |
| `src-50-rpg.js` | Bản nguồn rời của `50-rpg` | **`index.html` KHÔNG nạp file này. Sửa ở đây không có tác dụng.** |
| `aqua-test-v30.html` | Bản đóng băng để rollback | **Cấm sửa/xóa** |
| `manifest.webmanifest`, `icon.svg` | PWA | Giữ nguyên |
| `HANDOFF.MD` | Tài liệu này | Tên trên repo viết `.MD` hoa |

Thứ tự nạp cuối `index.html`: `roster-cam?v=31.1` → `hud?v=31.2.2` → `feel?v=31.3`.

## 2. ADR & Guardrails
### Quyết định kiến trúc
- **ADR-1 Sidecar IIFE:** tính năng mới nằm trong file `aqua-*.js` riêng. Không viết lại `index.html`; chỉ thêm/sửa thẻ `<script>`. (Thay cho yêu cầu cũ "một file HTML".)
- **ADR-2 Online-first:** Three.js r128 từ cdnjs, dự phòng `./three.min.js`.
- **ADR-3 Đổi file JS thì phải đổi cả ba:** `?v=` trong `index.html`, mục tương ứng trong `SHELL`, và `VERSION` của `sw.js`. Đã từng lỗi vì giữ nguyên `?v=`: máy chạy mãi bản cũ.
- **ADR-4 Người dùng đã bỏ** Parry (2.1) và Timing Ring (2.2). Không làm, không đề xuất lại.

### Bất biến (không được phá)
- Save key `aquaLife3d_v1`; giữ các bản backup (`_backup`, `_pre_v31`). Chỉ thêm trường mặc định khi tăng `schemaVersion`.
- Blindbox giá **45 xu**. Không khôi phục `#sellFish`.
- Giữ `#displayFish`, Phòng trưng bày, `#titleOverlay`, `#onboardOverlay`, `FISH_MOTION_CONFIG`.
- Sandbox cách ly hoàn toàn với hồ thật.
- Giữ Red Barito, Yellow Sentarum; mỗi cá có não, model và dữ liệu riêng.
- Phong cách thư giãn, không trẻ con; không dịch vụ, API key hay asset trả phí; không quảng cáo ép.
- Code hoàn chỉnh, không pseudocode, không làm mất tính năng đang chạy.

### Kỹ thuật
- Cấm `CapsuleGeometry`, `outputColorSpace`, `SRGBColorSpace`. Shader GLSL ES 1.00, tương thích iOS Safari.
- `dt <= 0.05`; dừng khi `document.hidden`; `dispose()` geometry/material tạm.
- Nút chạm ≥ 40px; tôn trọng `safe-area-inset`; ưu tiên dọc 360–430px.
- Hạt tối đa theo tier: 80 / 180 / 360. Không spam `PointLight`. Âm thanh bằng Web Audio, không MP3.

### Điểm móc và bẫy đã gặp
- `AQ.arena.play(events, battle)`, `AQ.arena.frame(rawDt)`, `AQ.arena.close()` bọc được từ sidecar. Sự kiện gồm `act, damage, heal, shield, tough, break, cutin, telegraph, phase, summon, down, end`.
- Scene trận đấu không được lộ ra qua `AQ.arena`; `roster-cam` lấy bằng `THREE.Scene.prototype.onBeforeRender`. Sidecar 3D mới phải nối tiếp hook này, không ghi đè.
- Đặt class có tiền tố (`aqh-`, `aqf-`). Class `.act` trùng tên nút đánh đã tạo ra ô tối giữa màn hình.
- `.ar-num` là node dùng lại, `MutationObserver` không thấy.

## 3. Full Feature Spec
Trạng thái: ✅ có trong code · 🟡 có một phần / chưa kiểm chứng đủ · ⬜ chưa có · ❌ đã bỏ

**Dữ liệu hiện có:** 16 loài (12 thường + 4 boss), 6 hệ, 39 skill, 13 nội tại, 10 Nature, 20 ải, 4 biome, 4 boss, 3 loại mồi, 12 thành tựu, hồ tối đa 4/5/6 cá theo tier.

| # | Ý tưởng | TT |
|---|---|---|
| **A** | **Hồ & Kho** | |
| 1 | `inTank`, cá mới có thể để trong kho (hồ luôn còn ≥1 con) | ✅ |
| 2 | Care-to-Combat: stress, đói, màu, trưởng thành → buff | 🟡 cần đối chiếu công thức |
| **B** | **Camera & Game feel** | |
| 3 | Góc ngang ↔ Sau vai | ✅ |
| 4 | Cut-in, hit-stop 60–90ms, rung, tối 30%, Quick-Ult | ✅ (tối dạng viền) |
| 5 | VFX + SFX Web Audio | 🟡 cơ bản; hoạt cảnh Tuyệt Kỹ = 2.3.1 |
| **C** | **Chiến đấu** | |
| 6 | 3 chiêu + 1 nội tại, Shared SP (max 5), năng lượng 0–100 | ✅ |
| 7 | Timing Ring, nút Parry | ❌ |
| 8 | Toughness/Break, telegraph, Boss 2 pha | ✅ |
| 9 | Manual ↔ Auto, tốc độ | ✅ |
| **D** | **Loài & đồ họa** | |
| 10 | Phân tầng Hero / Minion | 🟡 |
| 11 | `SPECIES_DB`, `SKILLS_DB`, texture cache theo nhu cầu | 🟡 |
| 12 | Rig A Channa/Cửu sừng (Barito, Sentarum, *andrao*, *aurantimaculata*, pháo hoa, *barca*, *Polypterus*); B Cổ Long (Ngân/Huyết/Kim Long, Hải Tượng); C Chình điện; D Amazon (Piranha, Payara, Peacock Bass, Hồng vĩ); E Cá đuối (mở rộng) | 🟡 mới có một phần loài |
| 13 | Độ hiếm, 4 vai trò (Càn Lướt/Tốc Kích/Áp Chế/Hào Quang), Nature, Skin (`platinum`, `bloodgold`, Super/Ultra/Mythic) | 🟡 trục vai trò chưa xác minh |
| **E** | **Kinh tế & thế giới** | |
| 14 | Blindbox 45 xu ✅; banner xoay 3 chủ đề, pity 30/40, mảnh boss 30–50, đột biến nuôi dưỡng ⬜ | 🟡 |
| 15 | 3–4 biome, boss scale 1.4–1.8x | ✅ biome; scale chưa đối chiếu |
| 16 | Phòng trưng bày, Skin, Sandbox, Cổ vật | ✅ |
| **F** | **Endgame** | |
| 17 | Tháp thử thách ✅; Hội quán (Gym) ⬜ | 🟡 |
| 18 | Ghost PvP bằng mã Base64, không server | ⬜ |

Khác: Thu phục (<30% HP hoặc Break) ✅ · AquaDex ✅ · Photo Mode ✅ · 2 tiền tệ (Xu Hồ / Ngọc) ✅.

**Ý tưởng hồ nuôi còn mở** (chưa đối chiếu code): cây thủy sinh mềm chỉnh được vị trí; chỗ trốn hợp lý cho cá 20–40cm; giải phẫu và chuyển động Red Barito giống thật; chọn bể dọc/ngang; tối đa 5 bể.

## 4. Incremental Roadmap & DoD
**DoD chung mọi bước:** `node --check` đạt · không lỗi console · vào trận và thoát Về hồ được · tốc độ game trở về bình thường · save cũ nạp được · ADR-3 đã làm · người dùng xác nhận trên điện thoại.

| Bước | Nội dung | DoD riêng | Trạng thái |
|---|---|---|---|
| 0 | v30 baseline | Có bản đóng băng | Xong |
| 1 (v31.1) | Roster + OTS cam | Đổi góc nhìn được | Xong, đã chạy live |
| 1.5 (v31.2.2) | HUD gọn | Không ô lạ, không chữ đè, thử trận Boss ở cả 2 góc | Đã upload; Boss chưa xác nhận |
| 2.3 (v31.3) | Game feel | Quick-Ult nhớ lựa chọn | Người dùng đánh giá ổn |
| 2.3.1a | Hoạt cảnh Tuyệt Kỹ Red Barito (rồng nước, xoáy) | ~2s, 4 nhịp, Quick-Ult bỏ qua, không rò mesh, FPS không tụt rõ | **Kế tiếp** |
| 2.3.1b | Yellow Sentarum (hào quang vàng, cột sáng) | Như trên | Chờ |
| 2.3.1c | Mẫu chung theo hệ cho cá còn lại | Đủ 6 hệ | Chờ |
| 2.4 | SFX Web Audio | 0 file MP3, có tắt tiếng | Chờ |
| 3 (v31.4) | Rig A–D, loài mới, vai trò | Chia A+B trước, C+D sau | Chờ |
| 4 (v31.5) | Banner/pity, mảnh, Gym, Ghost PvP | Không mất dữ liệu save | Chờ |

## 5. Current State & Known Bugs
**Đã xác minh (máy ảo, khổ dọc, ải 1-1, 2026-12-30):** ba sidecar cùng nạp, không lỗi trang. Khi thử v31.3, đánh Auto hết trận, Quick-Ult bỏ qua cut-in, tốc độ trở về 1.
**Đã xác nhận trên điện thoại:** HUD v31.2.1 nạp được (ảnh chụp); bản 2.3 có zoom/rung ổn.

**Lỗi / việc chưa kiểm chứng**
1. Hoạt ảnh Tuyệt Kỹ chưa có gì đặc trưng (mục tiêu 2.3.1).
2. Chưa thử trận Boss và góc `Sau vai` với HUD v31.2.2.
3. Lỗi thấy ở video v31.1, chưa kiểm lại: cá che tên Boss ở màn chuẩn bị ải 1-5; chữ tên chiêu bị cắt ở mép trái.
4. Chưa thử: mang cá `inTank:false` đi trận rồi Về hồ; Sandbox cách ly.
5. `index.html` thừa một thẻ `</body>` (chưa gây lỗi).
6. FPS trên máy thật với đồ họa cao chưa đo lại.
7. Chưa xác nhận chạy trên iOS (bạn của người dùng từng không mở được).
8. HUD đọc DOM theo phỏng đoán; đổi giao diện gốc có thể làm hỏng.

## 6. Next Action (duy nhất)
**Làm 2.3.1a: hoạt cảnh Tuyệt Kỹ cho Red Barito**, trong file mới `aqua-v31-ult.js`.
- Kích hoạt khi sự kiện `cutin` thuộc đơn vị có `sid === 'red_barito'`.
- 4 nhịp: tụ lực → cut-in (đã có) → linh thú nước lao vào địch → chớp + sóng xung kích.
- Thiết kế riêng, vẽ bằng code; tham khảo cảm giác game thu phục thú, không sao chép hình.
- Người dùng có thể gửi video mẫu trước; không có thì làm theo mô tả trên.
