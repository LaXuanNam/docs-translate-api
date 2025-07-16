# Git convention

## Các branch

| Branch                     | Chức năng                                                                                              |
| -------------------------- | ------------------------------------------------------------------------------------------------------ |
| **Production/Master/Main** | branch tồn tại xuyên suốt quá vòng đời của phần mềm được tạo mặc định trong Git khi ta tạo repository. |
| **Develop**                | branch develop phát triển chính, luôn tồn tại song song với master                                     |
| **Task/Feature**           | nhánh được tách từ branch chính nhằm mục đích xây dựng các tính năng riêng mà không phụ thuộc vào nhau |
| **Staging/Release**        | nhánh tách từ branch chính để kiểm tra và fix bug chuẩn bị cho việc ra mắt sản phẩm                    |
| **Hotfix**                 | nhánh tách từ master để fix gấp những bug còn tồn đọng mà trên release chưa xử lý hết                  |

## Quy tắc đặt tên

Các task branch thường có các loại cơ bản như sau:

- **feat**: chức năng mới
- **change**: sửa chức năng
- **refactor**: tối ưu hóa code
- **fix**: fix bug
- **hotfix**: hotfix production
- **docs**: bổ sung tài liệu
- **test**: thêm test
- **ci**: update CI/CD

### Đặt tên branch

Format chung: `[ticketID]_[Type]` VD: `WB01_feat`
TH cùng 1 ticket nhưng sửa lần 2 trở lên:
`[ticketID]_[Type]/[mô tả]` VD: `WB01_change/update_api`
TH hot fix hoặc không có ticket:
`hotfix/[mô tả]` VD: `hotfix/fix-authen...`

Phục vụ mục đích của convention này để :

- nhìn là hiểu nhánh để làm gì?
- link tới backlog để có full description

Branch chỉ được xoá khi task liên quan tới branch đã deploy trên production và ở trạng thái close.

Tùy yêu cầu cụ thể có thể bổ sung thêm ngày tháng vào tên nhánh.

### Nhập commit message

Format: `[ticketId]/[description]`

ví dụ:

`[WB01] Add content column`

Nếu 1 commit có nhiều thay đổi thì mô tả cụ thể theo danh sách.
