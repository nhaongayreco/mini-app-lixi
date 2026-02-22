// HƯỚNG DẪN CÀI ĐẶT
// 1. Mở một Google Sheets mới (https://sheets.new)
// 2. Chọn Tiện ích mở rộng (Extensions) -> Apps Script
// 3. Xóa đoạn mã cũ và dán TOÀN BỘ file này vào
// 4. Nhấn "Chạy" (phím Run) hàm "setupSheet" để nó tự tạo bảng và 10 dòng lì xì
// 5. Chọn Công bố (Deploy) -> Tùy chọn triển khai mới (New deployment)
// 6. Chọn loại: Ứng dụng Web (Web app). Quyền truy cập: "Bất kỳ ai kể cả ẩn danh" (Anyone)
// 7. Nhấn "Triển khai". Nó sẽ bắt bạn cấp quyền (Tiếp tục -> Nâng cao -> Đi tới ... (không an toàn)).
// 8. Sau khi xong, copy URL (Web app URL) dán vào dòng 2 trong file script.js của bạn.

function doGet(e) {
    var action = e.parameter.action;
    if (!action) return respond({ error: "No action provided" });

    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("LixiData");

    // 1. LẤY DANH SÁCH BAO LÌ XÌ VÀ TRẠNG THÁI
    if (action == "getEnvelopes") {
        // Lấy ID, Phần thưởng, Tên người đã mở
        var data = sheet.getRange(2, 1, 10, 4).getValues();
        var result = data.map(function (row) {
            // row[0] là ID (1->10)
            // row[3] là Tên người (nnếu có tên là đã mở)
            return {
                id: row[0],
                isOpened: row[3] !== "" // Ghi nhận đã mở nếu cột D (Họ Tên) có dữ liệu
            };
        });
        return respond(result);
    }

    // 2. MỞ BAO LÌ XÌ VÀ ĐIỀN THÔNG TIN
    if (action == "open") {
        var id = parseInt(e.parameter.id);
        var name = e.parameter.name;
        var phone = e.parameter.phone;
        var ip = e.parameter.ip;

        // Check trùng SĐT và IP (Chống gian lận)
        var allData = sheet.getRange(2, 1, 10, 6).getValues(); // Lấy từ cột A đến F
        for (var i = 0; i < allData.length; i++) {
            // Cột E (index 4) là SĐT
            if (allData[i][4] == phone && allData[i][4] !== "") {
                return respond({ success: false, message: "Số điện thoại " + phone + " đã nhận lì xì rồi!" });
            }
            // Cột F (index 5) là IP
            if (allData[i][5] == ip && allData[i][5] !== "" && ip !== "unknown_ip") {
                return respond({ success: false, message: "Mỗi thiết bị/mạng chỉ được tham gia một lần duy nhất!" });
            }
        }

        // Check bao này đã bị người khác mở chưa
        var rowIdx = id + 1; // Vì data lì xì bắt đầu từ dòng 2
        var currentName = sheet.getRange(rowIdx, 4).getValue(); // Cột D (Họ Tên)
        if (currentName !== "") {
            return respond({ success: false, message: "Rất tiếc, phong bao này đã được người khác nhanh tay lấy mất!" });
        }

        // Cập nhật thông tin vào Sheets
        var amount = sheet.getRange(rowIdx, 2).getValue(); // Lấy số tiền ở cột B
        var time = Utilities.formatDate(new Date(), "GMT+7", "dd/MM/yyyy HH:mm:ss");

        sheet.getRange(rowIdx, 3).setValue(time);  // Ghi thời gian
        sheet.getRange(rowIdx, 4).setValue(name);  // Ghi Tên
        sheet.getRange(rowIdx, 5).setValue("'" + phone); // Ghi SĐT (có dấu nháy để ko mất số 0)
        sheet.getRange(rowIdx, 6).setValue(ip); // Ghi IP

        return respond({ success: true, amount: amount, message: "Thành công" });
    }
}

function respond(obj) {
    // Config header để cho phép Frontend gọi bằng fetch một cách dễ dàng
    return ContentService.createTextOutput(JSON.stringify(obj))
        .setMimeType(ContentService.MimeType.JSON);
}

// HÀM CHẠY 1 LẦN ĐẦU ĐỂ TỰ ĐỘNG KHỞI TẠO BẢNG
function setupSheet() {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName("LixiData");

    if (!sheet) {
        sheet = ss.insertSheet("LixiData");
    } else {
        sheet.clear(); // Clear nháp cũ
    }

    // Tạo tiêu đề
    sheet.appendRow(["ID Lì Xì", "Phần Thưởng", "Thời gian mở", "Họ Tên", "Số điện thoại", "Địa chỉ IP", "Trạng thái IP"]);

    // In đậm tiêu đề
    sheet.getRange("A1:F1").setFontWeight("bold").setBackground("#d32f2f").setFontColor("white");

    // Đảo ngẫu nhiên giải thưởng (5x 50k, 3x 20k, 2x 10k)
    var awards = ["50k", "50k", "50k", "50k", "50k", "20k", "20k", "20k", "10k", "10k"];
    awards.sort(function () { return 0.5 - Math.random(); }); // Trộn ngẫu nhiên

    // Gắn giải thưởng vào 10 bao
    for (var i = 1; i <= 10; i++) {
        sheet.appendRow([i, awards[i - 1], "", "", "", ""]);
    }

    // Format lại cột cho đẹp
    sheet.setColumnWidth(1, 80);
    sheet.setColumnWidth(2, 100);
    sheet.setColumnWidth(3, 150);
    sheet.setColumnWidth(4, 200);
    sheet.setColumnWidth(5, 120);
    sheet.setColumnWidth(6, 150);
}
