---
name: dependency-versions
description: Bắt buộc dùng khi thêm/cài/nâng/hạ bất kỳ thư viện, package, hay dependency nào vào project (package.json, requirements.txt, pyproject.toml, go.mod, Cargo.toml, pom.xml, composer.json, Gemfile...). Chọn đúng phiên bản tương thích với core runtime đã khai báo bên dưới; không tự ý chọn bản cao hơn hay thấp hơn.
---

# Chọn phiên bản dependency

Khi thêm hoặc thay đổi bất kỳ thư viện nào, PHẢI tuân thủ:

## 1. Chọn đúng phiên bản — không tự ý cao/thấp hơn
- Chọn phiên bản **tương thích với core runtime** đã khai báo ở mục "Core versions" bên dưới. Nếu một bản mới của thư viện yêu cầu runtime cao hơn bản đang dùng → chọn bản thấp hơn tương thích, KHÔNG nâng runtime nếu chưa được yêu cầu.
- KHÔNG tự ý chọn bản mới nhất, cũng KHÔNG tự ý hạ xuống bản cũ hơn mức cần thiết. Chọn đúng bản phù hợp, không "phòng xa" theo hướng nào.
- Nếu người dùng chỉ định phiên bản cụ thể → dùng đúng bản đó.

## 2. Ghi phiên bản chính xác (pin), không dùng range mơ hồ
- Ghi phiên bản **cố định, chính xác** vào file quản lý dependency (`package.json`, `requirements.txt`, `pyproject.toml`, `go.mod`, `Cargo.toml`...).
- Tránh range lỏng lẻo (`^`, `~`, `*`, `>=`, `latest`) trừ khi người dùng yêu cầu rõ. Mặc định: pin đúng một phiên bản.
- Với npm: giữ `package-lock.json` đồng bộ. Với Python: ghi `==<version>`.

## 3. Xác minh trước khi ghi
- Kiểm tra phiên bản định dùng **thật sự tồn tại** và tương thích runtime (xem `engines`, `python_requires`, `go` directive... của thư viện đó).
- Nếu không chắc bản nào tương thích → HỎI người dùng thay vì đoán.

## 4. Nhất quán với phiên bản đã có
- Nếu thư viện (hoặc hệ sinh thái của nó) đã có trong project → theo đúng dòng phiên bản đang dùng, không lệch major/minor gây xung đột.

---

## Core versions (điền phiên bản runtime của project tại đây)

> Cập nhật danh sách này khi môi trường thay đổi. Mọi lựa chọn phiên bản thư viện phải khớp với các bản dưới đây.

| Runtime / Ngôn ngữ | Phiên bản |
|---|---|
| Node.js | 24.6.0 |
| npm | 11.13.0 |
| Python | 3.12.7 |
| _(thêm dòng khác nếu cần)_ | |