# YTH Queue Display

ระบบจอแสดงคิวรอรับบริการ โรงพยาบาลยางตลาด (Next.js App Router, React, Tailwind CSS 4, Lucide, Drizzle ORM และ MySQL2)

ออกแบบให้จอทีวีห้องตรวจ OPD ใช้งานเต็มหน้าจอได้ และต่อกับฐาน `hos` (HOSxP) และ `queue` (Q4U) เดิมโดย **อ่านข้อมูลอย่างเดียว** ไม่ต้องสร้างตารางหรือรัน migrations

## 1. เริ่มใช้งานแบบสาธิต

ต้องมี Node.js 20.9 ขึ้นไป (แนะนำ 22 LTS) และ npm

```bash
npm install
cp .env.example .env.local
npm run dev
```

เปิด `http://localhost:3007` จากนั้นคลิกไอคอนตั้งค่าเพื่อเลือกจุดบริการ ตัวอย่างข้อมูลจะมีป้าย **ข้อมูลสาธิต** ชัดเจน ไม่มีข้อมูลผู้ป่วยจริง

## 2. เชื่อมฐานข้อมูลโรงพยาบาลจริง

1. สร้างบัญชี MySQL สำหรับ `SELECT` เท่านั้นบนแต่ละเครื่อง DB แทนการใช้บัญชี `sa` และอนุญาตให้เชื่อมต่อจากเครื่อง Next.js เท่านั้น
2. เปิด `.env.local` และตั้งค่า `HOSXP_DB_*` กับ `QUEUE_DB_*` ให้ตรงฐานจริง
3. เปลี่ยน `QUEUE_DEMO_MODE=false` และตั้ง `NEXT_PUBLIC_DEFAULT_SERVICE_POINT_ID` ให้เป็นรหัส Q4U ของ OPD ที่ใช้งานจริง
4. รีสตาร์ต Next.js และทดสอบ `http://localhost:3007/api/queue/service-points` เพื่อดูรหัสจุดบริการ
5. เปิด `http://localhost:3007/?servicePointId=1` (แทน `1` ด้วย ID จริง) เพื่อแสดงคิวจุดนั้น

> ถ้าฐาน HOSxP เดิมเป็น `TIS620` ไม่จำเป็นต้องแปลงตาราง: ตัวเชื่อมต่อขอผลลัพธ์เป็น UTF-8 ผ่าน charset ของ connection และให้ MySQL แปลงข้อมูลอักขระฝั่งเซิร์ฟเวอร์

### การอนุญาตสิทธิ์ MySQL (ตัวอย่างเท่านั้น)

ให้ DBA สร้างบัญชีเฉพาะสำหรับแอป และใช้รหัสผ่านใหม่ที่รัดกุม ไม่คัดลอกรหัสผ่านจริงไว้ในโค้ด Git หรือภาพหน้าจอ

```sql
-- On HOSxP MySQL server: create a user limited to the application host.
CREATE USER 'yth_queue_ro'@'APP_SERVER_IP' IDENTIFIED BY 'REPLACE_WITH_STRONG_PASSWORD';
GRANT SELECT ON hos.ovst TO 'yth_queue_ro'@'APP_SERVER_IP';
GRANT SELECT ON hos.kskdepartment TO 'yth_queue_ro'@'APP_SERVER_IP';
GRANT SELECT ON hos.patient TO 'yth_queue_ro'@'APP_SERVER_IP';

-- On Q4U MySQL server, run separately (not on HOSxP server).
CREATE USER 'yth_queue_ro'@'APP_SERVER_IP' IDENTIFIED BY 'REPLACE_WITH_DIFFERENT_STRONG_PASSWORD';
GRANT SELECT ON queue.q4u_queue TO 'yth_queue_ro'@'APP_SERVER_IP';
GRANT SELECT ON queue.q4u_queue_group_detail TO 'yth_queue_ro'@'APP_SERVER_IP';
GRANT SELECT ON queue.q4u_service_points TO 'yth_queue_ro'@'APP_SERVER_IP';
GRANT SELECT ON queue.q4u_service_rooms TO 'yth_queue_ro'@'APP_SERVER_IP';
```

บัญชี MySQL คนละเซิร์ฟเวอร์สามารถใช้ชื่อเหมือนกันได้ แต่ควรตั้งรหัสผ่านต่างกัน อย่าใช้บัญชี superuser ในแอป

## 3. API ที่แปลงมาจาก Express เดิม

| เดิม | ใหม่ | คำอธิบาย |
| --- | --- | --- |
| `POST /queue/now-queue/:id` | `GET /api/queue/current?servicePointId=1` | ดึงคิวล่าสุด + คิวเรียกก่อนหน้า 4 คิวของวันนี้จาก Q4U |
| ไม่มี | `GET /api/queue/service-points` | ดึงรหัส/ชื่อจุดบริการ Q4U ที่มีอยู่ |
| `POST /queue/:vn` | `GET /api/queue/visit?vn=...` | ค้น VN จาก HOSxP (ปิดไว้จนกว่ากำหนด API key) |

### API ข้อมูลผู้ป่วย

เพื่อไม่เปิดเผยชื่อและ HN บนจอทีวี `visit` ไม่ถูกเรียกจากหน้าแสดงคิว และป้องกันด้วย secret `VISIT_API_KEY` ผ่าน HTTP header:

```bash
curl -H "x-internal-api-key: YOUR_INTERNAL_KEY" "http://localhost:3007/api/queue/visit?vn=YOUR_VN"
```

ตั้ง `VISIT_API_KEY` เป็นค่าสุ่มยาวและส่งคำขอผ่าน HTTPS หรือเครือข่ายที่เชื่อถือได้เท่านั้น หากไม่ต้องใช้งานส่วน VN ให้ปล่อยค่าว่างเพื่อปิด endpoint นี้ ใช้ firewall/VPN จำกัดการเข้าถึงตัวเว็บด้วย

### หมายเหตุสำคัญเกี่ยวกับสถานะ Q4U

ระบบนี้ยึดตาม SQL เดิมของคุณ: `q.is_completed = 'Y'` ใช้เป็นเหตุการณ์ **คิวที่เรียก/ดำเนินการล่าสุด** ไม่ได้แปลว่าเป็นคิวที่กำลังรอทั้งหมด ถ้าต้องการตารางคิวรอจริงหรือเรียกคิวหลายห้องพร้อมกัน ต้องตรวจโครงสร้างสถานะของตาราง Q4U เพิ่มเติมก่อนปรับ SQL

มีการแก้ `ORDER BY` เป็นเวลาเรียกล่าสุด `DESC` และกรองเฉพาะวันโรงพยาบาล (UTC+7) ข้อมูลจึงไม่ค้างเป็นคิวเมื่อวาน ส่วนคำสั่งอ่านใช้ bind parameter ป้องกัน SQL injection

## 4. จอทีวีและวิดีโอประชาสัมพันธ์

- เปิดหน้าเว็บบนทีวี/PC แล้วกดไอคอนเต็มหน้าจอ
- กดไอคอนลำโพงเพื่อเปิด/ปิดเสียงเรียกคิวอัตโนมัติ (เสียงภาษาไทยขึ้นอยู่กับเสียง TTS ที่ติดตั้งในเครื่องเปิดเว็บ)
- อัปเดตข้อมูลทุก **6 วินาที**; หากฐานข้อมูลล่ม แสดงเตือนและเก็บข้อมูลเดิมให้เห็นพร้อมป้ายว่าอาจไม่ใช่ข้อมูลล่าสุด
- ต้องการให้ด้านซ้ายแสดงวิดีโอแทนสไลด์: นำไฟล์ `hospital.mp4` ไปไว้ใน `public/media/` และเพิ่ม `NEXT_PUBLIC_MEDIA_VIDEO_URL=/media/hospital.mp4` ใน `.env.local` จากนั้นรีสตาร์ตเซิร์ฟเวอร์

## 5. ติดตั้งจริงด้วย Docker ในโรงพยาบาล

```bash
cp .env.example .env
# แก้ค่า .env และกำหนด QUEUE_DEMO_MODE=false ก่อนเริ่ม
docker compose up -d --build
```

เปิด `http://YOUR_APP_SERVER_IP:3007` โดยเซิร์ฟเวอร์ต้องเชื่อม TCP 3306 ไปยัง HOSxP และ Q4U ได้

> โปรดวางหลัง reverse proxy HTTPS ในเครือข่ายโรงพยาบาล และ **อย่าเปิดพอร์ต MySQL หรือ visit API สู่สาธารณะ**

## 6. ตรวจสอบก่อนใช้งานจริง

- ตรวจ `service_point_id` ใน DB จริงและตรวจว่าค่าคิว `is_completed='Y'` แปลตรงกับการเรียกคิวในหน้างาน
- ตรวจเวลาของ DB ว่าฟิลด์ `date_update/update_date` บันทึกเวลาประเทศไทยจริง
- ทดสอบหนึ่งคิวจากระบบ Q4U แล้วเทียบเลขคิว ห้องตรวจ และเวลาในจอใหม่
- ถ้าตารางใหญ่ ให้ DBA พิจารณา index จากผล `EXPLAIN` ในหน้าต่างบำรุงรักษา อย่ารัน DDL บน HIS ช่วงให้บริการ
- จัดวางจอให้ไม่เผยชื่อหรือเลข HN ของผู้ป่วย และจำกัดสิทธิ์ endpoint ที่มีข้อมูลส่วนบุคคล
