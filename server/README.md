# Grammar Garden — AI backend (Node.js)

GitHub Pages chỉ chạy frontend tĩnh; không thể lưu OpenAI API key trong HTML/JavaScript.

## Setup
1. Tạo dịch vụ Node.js (Render/Railway/Fly.io hoặc tương đương) trỏ đến thư mục `server`.
2. Thiết lập biến môi trường `OPENAI_API_KEY`, `ALLOWED_ORIGIN=https://hhghhghhg010655555-design.github.io`.
3. Build: `npm install`; start: `npm start`.
4. Cập nhật địa chỉ backend vào cấu hình frontend.

Không đưa API key vào repository. Cần rate limit, xác thực giáo viên, hạn mức chi phí, lưu dữ liệu và chống lạm dụng trước khi mở rộng công khai.

## API
POST /api/generate
Body: { grade: 6, topic: "Present simple", unit: "Unit 1", difficulty: "medium", count: 10, types: ["mcq","error-correction","sentence-transformation"], exclude: ["..."] }
Response: { questions: [...] }

Dữ liệu tạo bởi AI phải được kiểm tra và giáo viên duyệt trước khi dùng như đề kiểm tra chính thức. Nội dung theo Global Success cần mapping Unit được biên tập, không được AI tự gán tùy ý. Ma trận tuyển sinh theo tỉnh phải có nguồn và năm học.
