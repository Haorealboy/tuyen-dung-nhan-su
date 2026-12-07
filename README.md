# JobHub - Website tuyển dụng

Đồ án website tuyển dụng được xây dựng bằng HTML, CSS và JavaScript thuần. Dữ liệu mẫu, tài khoản, tin tuyển dụng và hồ sơ được lưu trong `localStorage` của trình duyệt.

## Cách chạy

1. Mở thư mục dự án `Web Tuyển dụng` trong Visual Studio Code.
2. Cài extension **Live Server** nếu máy chưa có.
3. Mở `index.html`, nhấn chuột phải và chọn **Open with Live Server** (hoặc nút **Go Live**).
4. Dùng cùng một địa chỉ và cổng khi kiểm thử. `localhost` và `127.0.0.1` được trình duyệt xem là hai origin khác nhau nên có `localStorage` riêng.

Không cần cài package hay chạy lệnh build. Google Identity Services cần kết nối Internet và Client ID web được cấu hình ở đầu `js/auth.js`; trong Google Cloud Console cần cho phép origin mà Live Server sử dụng.

## Liên hệ hỗ trợ

Nút hỗ trợ nổi gồm Hotline, Zalo và email. Hotline mở ứng dụng gọi điện, Zalo mở liên kết theo số điện thoại, còn email mở ứng dụng thư với tiêu đề/nội dung soạn sẵn. Các thông tin liên hệ được cấu hình trong `initializeSupportContact()` ở `js/main.js`.

## Tài khoản mẫu

| Vai trò | Email | Mật khẩu |
| --- | --- | --- |
| Quản trị viên | `admin@jobhub.vn` | `Admin@123` |
| Nhà tuyển dụng | `employer@jobhub.vn` | `Employer@123` |
| Ứng viên | `candidate@jobhub.vn` | `Candidate@123` |

Đây là tài khoản demo. Mật khẩu được lưu phía trình duyệt để phục vụ đồ án, không dùng cho dữ liệu hoặc tài khoản thật.

Tài khoản nhà tuyển dụng mẫu dùng công ty riêng **Công ty tuyển dụng mẫu**; có thể sửa tên, ngành nghề, địa chỉ, website và URL logo trong mục **Thông tin công ty** trên `employer.html`. Khi đăng ký nhà tuyển dụng mới, tên công ty được nhập cùng form và lưu thành hồ sơ công ty riêng. Logo nhận URL HTTPS, không upload ảnh vào `localStorage`.

## Các trang

- `index.html`: trang chủ, tìm kiếm nhanh và danh sách gợi ý.
- `jobs.html`: tìm kiếm, lọc và phân trang việc làm.
- `job-detail.html`: chi tiết tin, ứng tuyển và lưu tin yêu thích.
- `login.html`, `register.html`: tài khoản thường và đăng nhập Google.
- `profile.html`: hồ sơ đã ứng tuyển và việc đã lưu.
- `employer.html`: hồ sơ công ty, đăng/sửa/xóa tin và theo dõi hồ sơ ứng viên.
- `admin.html`: thống kê, duyệt tin và khóa tài khoản.

## Dữ liệu và trạng thái

Các khóa chính trong `localStorage` gồm `companies`, `jobs`, `users`, `currentUser`, `applications` và `savedJobs`. Tin mới của nhà tuyển dụng có trạng thái `pending`; chỉ tin `approved` (hoặc `active` để tương thích) mới xuất hiện công khai. Tin mẫu cũ không có trạng thái được xem là đã duyệt. Hồ sơ ứng tuyển dùng các trạng thái `submitted`, `viewed`, `interview`, `rejected`, tương ứng với “Đã nộp”, “Đã xem”, “Phỏng vấn”, “Từ chối”.

CV được lưu dưới dạng Blob trong IndexedDB (`jobhub-resume-files`, object store `resumes`); `localStorage` chỉ giữ tên, loại tệp và mã tham chiếu. Giới hạn kích thước là 15MB. Nhà tuyển dụng có thể xem PDF trong trình duyệt; DOCX được chuyển sang HTML an toàn ngay trên máy khách (Mammoth được tải từ CDN khi cần); DOC cũ có thể tải xuống nhưng không xem trước. Các đơn cũ chỉ có tên tệp cần ứng viên dùng nút **Cập nhật CV** trong `profile.html` để tải lại nội dung.

Để đặt lại dữ liệu demo, xóa dữ liệu site của đúng origin trong Developer Tools → **Application** → **Storage** (hoặc xóa cả **Local Storage** và **IndexedDB**), sau đó tải lại trang. Việc này xóa cả tài khoản, hồ sơ CV và dữ liệu do người dùng đã tạo trên origin đó.

## Câu hỏi bảo vệ

1. **Vì sao dự án không cần backend?**  
   Phạm vi đồ án là bản mô phỏng chạy tại trình duyệt; `localStorage` giúp lưu và đọc dữ liệu qua nhiều lần tải trang mà không cần máy chủ ứng dụng.

2. **Dữ liệu được lưu ở đâu và có chia sẻ giữa các máy không?**  
   Dữ liệu nằm trong `localStorage` theo origin của trình duyệt. Nó không tự đồng bộ giữa trình duyệt, thiết bị hoặc các origin khác nhau.

3. **Làm thế nào hệ thống phân biệt ứng viên, nhà tuyển dụng và admin?**  
   Mỗi tài khoản có trường `role`; trang được đánh dấu vai trò yêu cầu và `auth.js` chuyển người chưa đăng nhập hoặc sai vai trò về trang đăng nhập.

4. **Tại sao tin mới chưa xuất hiện ở trang việc làm?**  
   Tin mới được lưu với `status: "pending"`. Trang chủ, danh sách và chi tiết công khai chỉ lấy tin đã duyệt; admin đổi trạng thái sang `approved` để công bố.

5. **Tin tuyển dụng liên kết với công ty nào?**  
   Hồ sơ nhà tuyển dụng có `companyId`; mỗi tin lưu cùng ID này và `employerId`. Nhờ vậy admin, trang chi tiết và trang công khai hiển thị đúng công ty đăng tin.

6. **Làm sao tránh ứng viên nộp trùng một tin?**  
   Trước khi lưu, hệ thống tìm cặp `candidateId` và `jobId` trong `applications`. Nếu đã tồn tại thì không tạo hồ sơ mới.

7. **CV được xử lý và xem như thế nào khi ứng tuyển?**  
   File được lưu trong IndexedDB theo `applicationId`, còn `localStorage` chỉ giữ metadata. PDF xem bằng viewer của trình duyệt; DOCX chuyển đổi qua Mammoth và lọc HTML; DOC tải xuống. Đây vẫn là dữ liệu cục bộ, không gửi lên máy chủ.

8. **Các trạng thái hồ sơ ứng tuyển có ý nghĩa gì?**  
   `submitted`, `viewed`, `interview`, `rejected` lần lượt thể hiện đã nộp, đã xem, mời phỏng vấn và từ chối. Nhà tuyển dụng cập nhật trạng thái từ danh sách hồ sơ của tin.

9. **Dự án đáp ứng responsive và accessibility ra sao?**  
   CSS Grid/Flexbox và media query điều chỉnh bố cục theo viewport. Form có label và báo lỗi, bảng có vùng cuộn riêng, điều khiển hỗ trợ bàn phím và ảnh trang trí dùng `alt` rỗng.

10. **Đăng nhập Google có bảo mật như hệ thống production không?**  
    Không. GIS trả credential để client đọc thông tin hồ sơ và kiểm tra một số claim, nhưng không có backend xác minh chữ ký hoặc quản lý session an toàn. `localStorage` và phân quyền client-side chỉ phù hợp cho mô phỏng đồ án.
