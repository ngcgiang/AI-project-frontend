---
name: vietnamese-code-comments
description: Generate Vietnamese docstrings/comments for every function, with selective inline comments for complex logic. Use when asked to comment code, document functions, add docstrings, or annotate code in Vietnamese (viết comment, chú thích code, thêm docstring tiếng Việt).
---

# Comment Code Bằng Tiếng Việt

Tự động viết comment tiếng Việt cho từng hàm trong code. Mỗi hàm có một comment mô tả (docstring/block comment); hàm phức tạp được bổ sung comment in-line tại những đoạn khó hiểu.

## Khi Nào Dùng Skill Này

- Người dùng yêu cầu comment/chú thích code bằng tiếng Việt
- Thêm docstring cho hàm, class, module
- Giải thích logic phức tạp trong code có sẵn
- Chuẩn hóa comment trong codebase theo tiếng Việt

## Nguyên Tắc Cốt Lõi

1. **Mỗi hàm một comment mô tả** — Mọi hàm/method đều có docstring (hoặc block comment ngay trên hàm với ngôn ngữ không có docstring) nêu: hàm làm gì, tham số, giá trị trả về, và exception/lỗi có thể xảy ra.
2. **In-line chỉ khi cần** — Chỉ thêm comment in-line khi logic không tự giải thích được: thuật toán nhiều bước, công thức, xử lý edge case, magic number, workaround. KHÔNG comment những dòng hiển nhiên.
3. **Giải thích "tại sao", không lặp lại "cái gì"** — Comment tốt nói lý do và ràng buộc; code đã nói nó làm gì rồi.
4. **Không sửa code** — Chỉ thêm comment, giữ nguyên logic, tên biến, format hiện có. Không xóa comment cũ trừ khi được yêu cầu (comment tiếng Anh cũ có thể dịch sang tiếng Việt nếu người dùng muốn thay thế).
5. **Thuật ngữ kỹ thuật giữ nguyên tiếng Anh** — Không dịch các từ như: cache, callback, thread, request, response, token, queue, deadlock, race condition... Dịch gượng ép làm comment khó hiểu hơn.

## Quy Trình

1. **Đọc toàn bộ file** trước khi comment — hiểu ngữ cảnh, quan hệ giữa các hàm.
2. **Đánh giá độ phức tạp từng hàm**:
   - Hàm đơn giản (< ~15 dòng, luồng tuyến tính): chỉ cần docstring ngắn 1-3 dòng.
   - Hàm phức tạp (nhiều nhánh, vòng lặp lồng, thuật toán, xử lý lỗi nhiều tầng): docstring đầy đủ + comment in-line tại các điểm khó.
3. **Viết docstring theo convention của ngôn ngữ** (xem mẫu bên dưới).
4. **Rà lại**: xóa comment in-line nào chỉ lặp lại code.

## Dấu Hiệu Hàm "Phức Tạp" (cần in-line comment)

- Độ phức tạp cyclomatic cao: nhiều `if/elif`, `match`, vòng lặp lồng nhau
- Công thức toán học, thuật toán không phổ biến, bit manipulation
- Magic number / hằng số không tự giải thích
- Xử lý concurrency, retry, timeout
- Workaround cho bug của thư viện hoặc hành vi đặc thù của hệ thống
- Thứ tự thực hiện quan trọng (ví dụ: phải lock trước khi đọc)

## Mẫu Theo Ngôn Ngữ

### Python — docstring Google style

```python
def tinh_lai_suat(goc: float, lai_nam: float, so_thang: int) -> float:
    """Tính số tiền lãi theo lãi suất kép hàng tháng.

    Args:
        goc: Số tiền gốc (VND).
        lai_nam: Lãi suất năm, dạng thập phân (0.06 = 6%/năm).
        so_thang: Số tháng gửi, phải > 0.

    Returns:
        Tổng tiền lãi nhận được sau kỳ hạn.

    Raises:
        ValueError: Nếu so_thang <= 0 hoặc lai_nam âm.
    """
    if so_thang <= 0:
        raise ValueError(f"'so_thang' phải dương, nhận được {so_thang}")

    # Lãi kép: chia lãi năm thành lãi tháng rồi lũy thừa theo số tháng
    lai_thang = lai_nam / 12
    return goc * ((1 + lai_thang) ** so_thang - 1)
```

### Hàm đơn giản — docstring ngắn là đủ, KHÔNG in-line

```python
def la_email_hop_le(email: str) -> bool:
    """Kiểm tra chuỗi có đúng định dạng email hay không."""
    return bool(EMAIL_PATTERN.match(email))
```

### Hàm phức tạp — docstring + in-line có chọn lọc

```python
def gop_khoang(khoang_list: list[tuple[int, int]]) -> list[tuple[int, int]]:
    """Gộp các khoảng [start, end] chồng lấn nhau thành danh sách khoảng rời rạc.

    Args:
        khoang_list: Danh sách khoảng, không cần sắp xếp trước.

    Returns:
        Danh sách khoảng đã gộp, sắp xếp tăng dần theo start.
    """
    if not khoang_list:
        return []

    # Phải sort theo start trước thì mới gộp được bằng một lượt duyệt
    da_sap_xep = sorted(khoang_list)
    ket_qua = [da_sap_xep[0]]

    for start, end in da_sap_xep[1:]:
        prev_start, prev_end = ket_qua[-1]
        if start <= prev_end:
            # Chồng lấn hoặc chạm nhau: mở rộng khoảng cuối thay vì thêm mới
            ket_qua[-1] = (prev_start, max(prev_end, end))
        else:
            ket_qua.append((start, end))

    return ket_qua
```

### JavaScript / TypeScript — JSDoc

```typescript
/**
 * Gửi request có retry với exponential backoff.
 *
 * @param url - Endpoint cần gọi.
 * @param soLanThu - Số lần thử tối đa (mặc định 3).
 * @returns Response đã parse JSON.
 * @throws {Error} Khi hết số lần thử mà vẫn thất bại.
 */
async function fetchCoRetry(url: string, soLanThu = 3): Promise<unknown> {
  for (let lan = 0; lan < soLanThu; lan++) {
    try {
      const res = await fetch(url);
      if (res.ok) return res.json();
    } catch {
      // Nuốt lỗi để thử lại; lần cuối sẽ throw ở dưới
    }
    // Backoff: 1s, 2s, 4s... tránh dồn tải lên server đang lỗi
    await new Promise((r) => setTimeout(r, 1000 * 2 ** lan));
  }
  throw new Error(`Gọi ${url} thất bại sau ${soLanThu} lần thử`);
}
```

### Các ngôn ngữ khác

- **Java/C#**: Javadoc `/** ... */` hoặc XML doc `/// <summary>` với nội dung tiếng Việt.
- **Go**: comment `//` ngay trên hàm, bắt đầu bằng tên hàm theo convention Go (`// TinhTong tính tổng...`).
- **Rust**: doc comment `///` phía trên hàm.
- **SQL**: block comment `--` trên mỗi CTE/query phức tạp.

## Những Điều KHÔNG Làm

```python
# TỆ: lặp lại code, không thêm thông tin
i = i + 1  # tăng i lên 1

# TỆ: comment mọi dòng của hàm đơn giản
def cong(a, b):
    # cộng a với b
    return a + b  # trả về kết quả

# TỆ: dịch thuật ngữ gượng ép
# khóa luồng chết  ->  nên viết: deadlock

# TỐT: giải thích lý do không hiển nhiên
time.sleep(0.1)  # API giới hạn 10 req/s, phải giãn nhịp giữa các lần gọi
```

## Checklist Trước Khi Hoàn Thành

- [ ] Mọi hàm/method public đều có docstring tiếng Việt
- [ ] Docstring nêu đủ: mục đích, tham số, giá trị trả về, exception (nếu có)
- [ ] Comment in-line chỉ xuất hiện ở logic thực sự khó hiểu
- [ ] Không có comment nào chỉ lặp lại nội dung của dòng code
- [ ] Thuật ngữ kỹ thuật giữ nguyên tiếng Anh
- [ ] Logic code không bị thay đổi
