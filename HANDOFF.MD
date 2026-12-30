# HANDOFF.md — Aqua Life 3D · Abyss Arena (v30 → v31.x)
> Cập nhật: 2026-12-30 | Repo: https://github.com/laho8642-prog/Aqua-test (branch `main`)
> Live URL: https://laho8642-prog.github.io/Aqua-test/
> Runtime mục tiêu: POCO M7 Pro 5G (Android, 8GB RAM, 120Hz, Portrait 360–430px ưu tiên), iOS Safari, Windows/Laptop.

## 1. BỐI CẢNH & GIỚI HẠN QUY TRÌNH
- Quy trình: người dùng chỉnh sửa trên điện thoại; ngân sách AI ngoài (`arena.ai`, `claude-sonnet-5.6`) ~1 lượt/ngày.
- Vấn đề công cụ đã ghi nhận: `index.html` nguyên khối (Monolithic Single-File) hay bị **Middle-Truncation** khi AI fetch từ GitHub; một số phiên bị chặn fetch URL hoàn toàn; chat dài nhanh chạm **Session Token Usage Limit**.
- Chiến lược bắt buộc: **Code Splitting dần** + **Non-Invasive Sidecar (`IIFE`)**, mỗi lượt chỉ giải quyết 1 Delta Scope nhỏ, tuyệt đối không viết lại toàn bộ `index.html`.

## 2. BẢN ĐỒ FILE THỰC TẾ TRÊN REPO (`Aqua-test/main`)
| File | Vai trò & Trạng thái | Ghi chú kỹ thuật |
|---|---|---|
| `aqua-test-v30.html` | **Cold Backup đóng băng** | CẤM sửa/xóa. Dùng rollback khẩn cấp. |
| `index.html` | Entry point game (đã lên v31.1) | Chứa phần lớn UI/HUD gốc (`#battleHud`), WebGL & engine hồ; cần xác minh thẻ `<script src="./aqua-v31-hud.js?v=31.2"></script>` trước `</body>`. |
| `three.min.js` | Offline fallback Three.js r128 | CẤM AI tải đọc để tránh tốn token. |
| `sw.js` | Service Worker (Online-First) | Đã xác nhận: `VERSION = 'aqualife-v31-2'`, `SHELL` có `'./aqua-v31-roster-cam.js?v=31.1'` và `'./aqua-v31-hud.js?v=31.2'`. Lưu ý: dùng `VERSION` (không phải `CACHE_NAME`). |
| `src-50-rpg.js` | Domain RPG (`AQ.rpg`) | Chỉ chứa logic chỉ số, `careBuff` (+5%..+15%), Nature, Evolution (stage 0–2, max Lv40), Bond, `createFish`/`addFish`, Blindbox rates, `captureChance`, `stars`, `towerEnemies`, `checkAchievements`. **KHÔNG chứa code vẽ HUD trận đấu.** |
| `aqua-v31-roster-cam.js` | Sidecar v31.1 (`window.AquaV31`) | Đang chạy ổn trên live. Chứa `inTank` (`V30_KEEP_IN_TANK = true`), backup `_backup`/`_pre_v31`, UI `🐟 Hồ / Kho`, OTS Camera (`THREE.Scene.prototype.onBeforeRender`/`onAfterRender`, `CAM_KEY = 'aqualife_v31_cam'`, nút `.v31-cam` trong `#battleHud .bt-tools`). |
| `aqua-v31-hud.js` | Sidecar v31.2.1 (`window.AquaHUD`) | Heuristic DOM Sidecar (~688 dòng, ~28.5 KB, kill switch `?hud=0`, tag chẩn đoán `HUD v31.2.1 · N cá`). **Chưa xác nhận chạy trên live** (xem Mục 6). |
| `manifest.webmanifest`, `icon.svg` | PWA config & icon | Giữ nguyên (Frozen). |

## 3. KIẾN TRÚC & RÀNG BUỘC BẢO TOÀN (ADR & NON-REGRESSION)
- **Online-First:** nạp Three.js r128 từ CDN `cdnjs` trước → dự phòng `./three.min.js` + `sw.js`; có `Network & Backend Adapter` (`LocalFallbackProvider`, `pendingSync`, badge `ONLINE`/`OFFLINE DỰ PHÒNG`, Export/Import JSON).
- **Save Migration an toàn:** giữ `localStorage` key `aquaLife3d_v1`; tự backup sang `aquaLife3d_v1_backup` (và `aquaLife3d_v1_pre_v31` trong v31.1); chỉ bổ sung trường mặc định khi tăng `schemaVersion`.
- **Tài sản & Quyết định v30 bất biến:**
  - Giữ Blindbox giá đúng **45 xu**.
  - **CẤM khôi phục `#sellFish`** / bán cá trực tiếp.
  - Giữ **`#displayFish`**, **Phòng trưng bày (Exhibition Gallery)**, **`#titleOverlay`**, **`#onboardOverlay`**, `FISH_MOTION_CONFIG` (nếu có).
  - Giữ **Sandbox cách ly 100%** (`liveState` vs `sandboxState`).
  - Giữ **Red Barito** & **Yellow Sentarum (*Channa marulioides*)** cùng cơ chế nhiều cá bơi chung.
- **Hợp nhất hệ thống v30 + ý tưởng mới (tránh đá nhau):**
  - `ELEMENTS_DB` (6 hệ: Thủy, Hỏa, Mộc/Độc, Quang, Ám, Cổ Đại; `1.5x / 1.0x / 0.65x`) **×** `role` (4 vai trò chiến thuật: Càn Lướt / Tốc Kích / Áp Chế / Hào Quang) = **2 trục trực giao**.
  - Giữ **`Shared SP` (max 5)** + **`ultEnergy` (0–100)** của v30; ở Bước 2 chỉ lồng **Timing Ring** vào Ultimate sẵn có và **Parry Window** vào Telegraph Boss.
  - Giữ `NATURES_DB` (10+ tính cách ảnh hưởng ±10% chỉ số & AI bơi), `COSMETICS_DB` (3D sockets: `head/dorsal/tail/aura`, tách khỏi Cổ vật), `STAGES_DB`, `BOSS_DB`, `SHOP_DB`, Capture (<30% HP hoặc Break), Follow-up/Bond, AquaDex, Photo Mode, 2 tiền tệ (Xu Hồ / Ngọc Vực Thẳm).
- **WebGL / Three.js r128 & Mobile Guardrails:**
  - CẤM: `CapsuleGeometry`, `outputColorSpace`, `SRGBColorSpace` (dùng `THREE.sRGBEncoding`).
  - GLSL ES 1.00: không biến chưa khai báo (`fres`), không gán lại biến `const`, tương thích `mediump`/`highp` trên iOS Safari.
  - Performance: `dt <= 0.05`, dừng `requestAnimationFrame` khi `document.hidden`, bắt `webglcontextlost`/`webglcontextrestored`, hạn chế `backdrop-filter: blur` ở Preset Low/Medium, `dispose()` sạch mesh/geometry/material tạm, touch target ≥40–42px, tôn trọng `safe-area-inset`.
  - Ngân sách 3D: dùng **Parametric Procedural Spine Segments** (16–24 đốt Hero/Battle, 10–14 đốt Hồ nuôi, 8–10 đốt Minion/Xa — không dùng `SkinnedMesh`), `InstancedMesh` cho sỏi/rong/hạt, PBR `CanvasTexture` cache (512px mobile / 1024px PC).

## 4. TỔNG HỢP ĐỦ 18 Ý TƯỞNG GỐC (CHIA NHÓM A–F)
- **A. Hồ & Kho cá:** (1) Tách `inTank` (cá mới mặc định vào kho); (2) Nối chỉ số chăm cá (`stress`, đói, % màu, trưởng thành) → buff chiến đấu (`Care-to-Combat`).
- **B. Camera & Game Feel nhẹ:** (3) Camera Off-Axis 3/4 OTS kiểu Pokémon GO (giữ toggle về Góc ngang); (4) Cut-in 0.8–1.2s, Hit-stop 60–90ms, rung nhẹ, giảm sáng nền 30% + công tắc Quick-Ult; (5) VFX nhẹ (`RingGeometry`, `emissive`, `THREE.Line` — cấm spam particle/`PointLight`) + Web Audio API SFX (0 MP3).
- **C. Chiến đấu chủ động (CTB/ATB + Real-time Command):** (6) Bộ 3 Chủ động + 1 Nội tại (đồng bộ với `Shared SP` + `ultEnergy`); (7) Timing Ring (100% / 115% / 130%) + nút Kè vây Parry; (8) Toughness/Break Gauge + Telegraph 0.8s + đổi pha Boss 50% HP; (9) Manual ↔ Auto x1.5/x2 (Auto khóa uy lực 100%).
- **D. Loài cá & Đồ họa 3D:** (10) Phân tầng Hero vs Minion Asset Budget; (11) `SPECIES_DB` + `SKILLS_DB` + On-Demand Texture Cache; (12) 4 Procedural Rig Archetypes — **A** (Channa/Cửu sừng: Red Barito, Yellow Sentarum, *Channa andrao*, *aurantimaculata*, pháo hoa đốm vàng, *Channa barca*, *Polypterus*), **B** (Cổ Long: Ngân Long, Huyết Long, Kim Long Quá Bối, Hải Tượng Long), **C** (Serpentine Electric: Chình điện + `THREE.Line`), **D** (Amazon: Piranha, Payara, Peacock Bass, Hồng vĩ mỏ vịt) + khe mở rộng **Rig E** (Cá đuối); (13) Bậc hiếm, 4 vai trò khắc chế, Nature, Skin/Đột biến (`platinum`, `bloodgold`, Super/Ultra/Mythic).
- **E. Kinh tế & Thế giới:** (14) Blindbox 45 xu + Banner xoay vòng 3 chủ đề (Soft Pity từ 30 / Hard Pity 40) + Mảnh Boss (30–50) + Đột biến nuôi dưỡng; (15) 3–4 Biome (chỉ đổi fog/light) + Boss scale 1.4x–1.8x; (16) Phòng trưng bày, Skin, Sandbox, khe Held Items/Cổ vật.
- **F. Endgame:** (17) Hội quán (Gym) & Tháp thử thách; (18) Asynchronous Ghost PvP qua mã Base64 không cần server.

## 5. LỘ TRÌNH THỰC THI (6 CHẶNG: BƯỚC 0 → BƯỚC 4, ĐANG DỪNG Ở BƯỚC 1.5)
| Bước | Phiên bản / Tên chặng | Phạm vi kỹ thuật | Trạng thái (2026-12-30) |
|---|---|---|---|
| **0** | v30 Baseline | Core Aquarium + RPG (`src-50-rpg.js`), Online-First, Save backup, Blindbox 45 xu, Sandbox. | **XONG** (đóng băng `aqua-test-v30.html`) |
| **1** | v31.1 · Roster & OTS Cam | Sidecar `aqua-v31-roster-cam.js`: `inTank` Opt-in + `Góc ngang ↔ Sau vai` 3v3 bậc thang. | **XONG — đang chạy live** (60 FPS, `ONLINE · 8`) |
| **1.5** | v31.2.1 · Combat HUD Declutter *(Blocking Refactor)* | Sidecar `aqua-v31-hud.js`: 1-row toolbar (bỏ trùng `×`), 6 micro-bars kẹp vùng an toàn, Dedicated Boss Bar, Bottom Dock (chừa khe 72px cho Parry), anti-overlap FCT tiếng Việt. | **ĐANG VƯỚNG — chưa xác nhận lên hình** |
| **2** | v31.3 · Interactive Combat Feel | Combat FSM chống kẹt, Timing Ring (100/115/130%), Parry Window (0.8s, -50–70% dmg, +25 năng lượng), Hit-stop 60–90ms, Cut-in, Backdrop Dimming -30%, Quick-Ult, Auto-lock 100%, Web Audio SFX. | **CHỜ Bước 1.5 pass** |
| **3** | v31.4 · Rig A–D & Species | Mở rộng `SPECIES_DB` + `SKILLS_DB` (tách A+B trước, C+D sau nếu dài) + Minion 8–10 đốt + Texture Cache + 3–4 Biome + trục `role`. | **CHƯA LÀM** |
| **4** | v31.5 · Hybrid Economy & Endgame | Banner Pity 30/40, Shard Crafting (30–50 mảnh), Evolution Morph (`platinum`/`bloodgold`), Gym/Tower hoàn thiện, Ghost PvP mã Base64. | **CHƯA LÀM** |

## 6. TIẾN TRÌNH HIỆN TẠI, NỢ KỸ THUẬT & LỖI ĐÃ QUAN SÁT
- **Trạng thái live mới nhất (video test `1000027914.mp4`):** game chạy mượt 60 FPS (`ONLINE · 8`, Boss 2 pha `Ngài Rễ Đước` / `Thần Trễ Rễ Đước L9`, Vỡ Giáp, triệu hồi đệ, Phối hợp, 4 sao; chỉ khựng thoáng lúc thoát về hồ). **Tuy nhiên `aqua-v31-hud.js` v31.2.1 CHƯA hoạt động trong video đó** — không hiện nhãn `HUD v31.2.1 · N cá` lẫn `HUD v31.2.1 ERR`, vẫn là HUD gốc v31.1.
- **3 giả thuyết cần kiểm tra đầu tiên cho Bước 1.5:**
  1. Cache cũ trên tab Chrome thường (`sw.js` dùng `cacheFirst` theo query `?v=`, video test ở 10 tab thường chứ chưa rõ Tab Ẩn danh).
  2. File `aqua-v31-hud.js` chưa lên đúng tên/vị trí hoặc `index.html` chưa có dòng `<script src="./aqua-v31-hud.js?v=31.2"></script>` trước `</body>` (chưa đọc kiểm chứng trực tiếp được 2 file này).
  3. Sidecar đã nạp nhưng kẹt im lặng ở `findButtons()` hoặc `modalOpen()`.
- **Nợ kỹ thuật & lệch nhỏ giữa Spec vs Code thật:**
  - `aqua-v31-roster-cam.js` hiện **chặn không cho cất xuống 0 cá** (`S.fishes.length <= 1`), vì engine v30 yêu cầu hồ luôn còn ≥1 con (khác spec gốc mong muốn 0 cá).
  - Code vẽ **`#battleHud` vẫn nằm trong `index.html`**, chưa tách thành module riêng (`battle-hud.js`) nên `aqua-v31-hud.js` đang phải đọc DOM gián tiếp (heuristic).
  - Chưa test kỹ màn **cá `inTank: false` mang đi trận rồi thoát Về hồ** (đảm bảo không lọt vào hồ nuôi) và **Sandbox cách ly**.
- **Lỗi UI cũ phát hiện thêm từ video (gom vào bản `v31.2.2`):**
  - Màn chuẩn bị ải `1-5` (`00:02`): mô hình cá xanh đè lên tên Boss `Ngài Rễ Đước / Lv9 · BOSS 2 pha`.
  - Trong trận (`00:08–00:10`): chữ tên chiêu/hiệu ứng dọc mép trái (`HƯƠNG HOÀNG VÂY`, `ỐI HỢP!`, `LONG NGƯ CUỒNG NỘ`, `HOÀNG KIM NHẬT THỰC`) bị cắt lẹm.
  - Nút `Sau vai` bị lẹm mép phải; trùng nút `×`; 6 thẻ máu hộp đen đè nhau nặng ở góc `Sau vai` (góc `Góc ngang` tách thoáng hơn); FCT đè lên thẻ máu.

## 7. VIỆC LÀM TIẾP THEO (CHỐT BƯỚC 1.5 TRƯỚC KHI QUA BƯỚC 2)
1. Mở kiểm tra `https://laho8642-prog.github.io/Aqua-test/aqua-v31-hud.js?v=31.2.1` (phải thấy header `v31.2.1`, không phải 404).
2. Xác nhận cuối `index.html` có `<script src="./aqua-v31-hud.js?v=31.2"></script>` ngay trước `</body>` (nếu đổi sang `?v=31.2.1` thì đồng bộ cả `SHELL` và tăng `VERSION` trong `sw.js` lên `'aqualife-v31-2-1'`).
3. Test lại bằng **Tab Ẩn danh** — xác nhận góc dưới phải hiện `HUD v31.2.1 · N cá`.
4. Nếu vẫn không hiện nhãn → xuất `v31.2.2` gắn badge báo ngay khi script nạp + fix lỗi đè chữ màn `1-5` & cắt chữ mép trái.
5. Chỉ khi Bước 1.5 pass mới soạn Prompt **Bước 2 (Combat FSM + Timing Ring + Parry + Hit-stop)**.
