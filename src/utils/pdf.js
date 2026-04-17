import RNHTMLtoPDF from 'react-native-html-to-pdf';

export const generateInvoicePDF = async (invoice, items, customerName, transportName, createdByName, supportedByName) => {
  const itemRows = items
    .map((item, index) => {
      const qtyDisplay =
        item.unit === 'meters'
          ? `${item.length || 0} × ${item.pieces || 0} = ${item.quantity || 0} mtrs`
          : `${item.quantity || 0} pcs`;

      const skuLabel = [item.sku_code, item.item_name].filter(Boolean).join(' - ') || 'N/A';

      return `
        <tr>
          <td style="text-align:center">${index + 1}</td>
          <td>${skuLabel}</td>
          <td style="text-align:center">${qtyDisplay}</td>
          <td style="text-align:right">&#8377;${parseFloat(item.rate || 0).toFixed(2)}</td>
          <td style="text-align:right">&#8377;${parseFloat(item.total || 0).toFixed(2)}</td>
        </tr>
      `;
    })
    .join('');

  const transportRow = transportName
    ? `<strong>Transport:</strong> ${transportName}<br>`
    : '';
  const createdByRow = createdByName
    ? `<strong>Created By:</strong> ${createdByName}<br>`
    : '';
  const supportedByRow = supportedByName
    ? `<strong>Supported By:</strong> ${supportedByName}<br>`
    : '';

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
          font-family: Arial, sans-serif;
          margin: 24px;
          font-size: 12px;
          color: #222;
        }
        .header {
          text-align: center;
          margin-bottom: 12px;
          padding-bottom: 10px;
          border-bottom: 2px solid #333;
        }
        .company-name {
          font-size: 22px;
          font-weight: bold;
          letter-spacing: 1px;
          color: #111;
        }
        .company-details {
          font-size: 11px;
          color: #555;
          margin-top: 4px;
          line-height: 1.5;
        }
        .invoice-meta {
          display: flex;
          justify-content: space-between;
          margin: 14px 0;
          font-size: 12px;
          line-height: 1.8;
        }
        .meta-left { flex: 1; }
        .meta-right { text-align: right; }
        table {
          width: 100%;
          border-collapse: collapse;
          margin-top: 14px;
          font-size: 12px;
        }
        th {
          background: #f0f0f0;
          border: 1px solid #bbb;
          padding: 7px 10px;
          font-size: 12px;
          font-weight: bold;
          text-align: left;
        }
        td {
          border: 1px solid #ccc;
          padding: 7px 10px;
          font-size: 12px;
          vertical-align: top;
        }
        .total-row td {
          font-weight: bold;
          font-size: 13px;
          background: #f9f9f9;
        }
        .footer {
          margin-top: 20px;
          font-size: 10px;
          color: #777;
          line-height: 1.6;
          border-top: 1px solid #eee;
          padding-top: 10px;
        }
        .signature-row {
          display: flex;
          justify-content: space-between;
          margin-top: 50px;
          font-size: 11px;
          color: #555;
        }
        .stamp-area {
          border: 1px dashed #ccc;
          width: 120px;
          height: 80px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #bbb;
          font-size: 10px;
          border-radius: 4px;
        }
      </style>
    </head>
    <body>
      <div class="header">
        <div class="company-name">OM SHREE TEXTILES</div>
        <div class="company-details">
          214/16, J.B. Street, Kolkata - 700 007<br>
          GSTIN: 19AAGFO2992P1ZD
        </div>
      </div>

      <div class="invoice-meta">
        <div class="meta-left">
          <strong>Invoice No:</strong> ${invoice.invoice_number}<br>
          <strong>Customer:</strong> ${customerName || 'N/A'}<br>
          ${transportRow}
          ${createdByRow}
          ${supportedByRow}
        </div>
        <div class="meta-right">
          <strong>Date:</strong> ${invoice.invoice_date}
        </div>
      </div>

      <table>
        <thead>
          <tr>
            <th style="width:5%; text-align:center">#</th>
            <th style="width:40%">Description</th>
            <th style="width:25%; text-align:center">Quantity</th>
            <th style="width:15%; text-align:right">Rate</th>
            <th style="width:15%; text-align:right">Amount</th>
          </tr>
        </thead>
        <tbody>
          ${itemRows}
        </tbody>
        <tfoot>
          <tr class="total-row">
            <td colspan="4" style="text-align:right"><strong>GRAND TOTAL</strong></td>
            <td style="text-align:right"><strong>&#8377;${parseFloat(invoice.total_amount || 0).toFixed(2)}</strong></td>
          </tr>
        </tfoot>
      </table>

      <div class="footer">
        <p><strong>Terms &amp; Conditions:</strong></p>
        <p>1. All disputes subject to Kolkata jurisdiction.</p>
        <p>2. Goods once sold will not be taken back.</p>
        <p>3. Interest @ 24% p.a. will be charged on delayed payments.</p>
      </div>

      <div class="signature-row">
        <div>
          <div class="stamp-area">Stamp / Seal</div>
        </div>
        <div style="text-align:right">
          <p>For OM SHREE TEXTILES</p>
          <br><br><br>
          <p>Authorised Signatory</p>
        </div>
      </div>
    </body>
    </html>
  `;

  const fileName = `Invoice_${invoice.invoice_number.replace(/[^a-zA-Z0-9]/g, '_')}`;

  const result = await RNHTMLtoPDF.convert({
    html,
    fileName,
    directory: 'Documents',
    base64: false,
  });

  if (!result.filePath) {
    throw new Error('PDF generation failed - no file path returned');
  }

  return result.filePath;
};
