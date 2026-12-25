/* ขยายกรอบหมู่บ้านให้เป็นแผนที่ผืนใหญ่ ก่อนสคริปต์อื่นอ่านค่า  พิกัดช่องของหมู่บ้านไม่เปลี่ยน */
(function () { 'use strict'; const M = window.MAPDATA, W = window.WORLD, dx = W.ox - M.ox, dy = W.oy - M.oy; Object.assign(M, { w: W.w, h: W.h, ox: W.ox, oy: W.oy }); M.falls = [M.falls[0] + dx, M.falls[1] + dy, ...M.falls.slice(2)]; window.SAVE_PREFIX = 'open-'; })();
