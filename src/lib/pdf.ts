import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Invoice } from '../types';

export const generateInvoicePDF = (invoice: Invoice) => {
  const doc = new jsPDF();
  
  // Header
  doc.setFontSize(24);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(33, 37, 41);
  doc.text("INVOICE", 14, 22);
  
  doc.setFontSize(12);
  doc.setTextColor(55, 65, 81);
  doc.text("BharatBill Pvt Ltd", 14, 32);
  doc.setFontSize(10);
  doc.setTextColor(107, 114, 128);
  doc.text("123 Business Park, Mumbai, Maharashtra 400001", 14, 38);
  doc.text("GSTIN: 27AABCB1234C1Z5", 14, 43);
  
  doc.setFontSize(10);
  doc.setTextColor(55, 65, 81);
  doc.setFont('helvetica', 'normal');
  doc.text(`Invoice No:`, 140, 32);
  doc.text(`Date:`, 140, 38);
  doc.text(`Place of Supply:`, 140, 44);
  
  doc.setFont('helvetica', 'bold');
  doc.text(`${invoice.invoiceNumber}`, 165, 32);
  doc.text(`${new Date(invoice.date).toLocaleDateString()}`, 165, 38);
  doc.text(`${invoice.stateOfSupply}`, 165, 44);

  // Bill To section
  doc.setDrawColor(229, 231, 235);
  doc.line(14, 52, 196, 52);

  doc.setFont('helvetica', 'bold');
  doc.text("Bill To:", 14, 60);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(33, 37, 41);
  doc.text(invoice.customerName, 14, 67);
  doc.setFontSize(10);
  doc.setTextColor(107, 114, 128);
  if (invoice.customerGstin) {
    doc.text(`GSTIN: ${invoice.customerGstin}`, 14, 73);
  }

  // Table data formatting
  const tableData = invoice.items.map((item, index) => [
    index + 1,
    item.name,
    item.quantity,
    item.price.toFixed(2),
    item.gstRate + '%',
    (item.quantity * item.price).toFixed(2),
    (item.cgst + item.sgst + item.igst).toFixed(2),
    item.total.toFixed(2)
  ]);

  autoTable(doc, {
    startY: 82,
    head: [['#', 'Item Name', 'Qty', 'Rate', 'GST %', 'Taxable', 'Tax Amt', 'Total']],
    body: tableData,
    theme: 'grid',
    headStyles: { fillColor: [59, 130, 246], textColor: 255, fontStyle: 'bold' },
    styles: { fontSize: 9, cellPadding: 3 },
    columnStyles: {
      0: { cellWidth: 10 },
      2: { halign: 'center' },
      3: { halign: 'right' },
      4: { halign: 'center' },
      5: { halign: 'right' },
      6: { halign: 'right' },
      7: { halign: 'right' }
    }
  });

  // Summary calculation and layout
  const finalY = (doc as any).lastAutoTable.finalY || 85;
  
  doc.setDrawColor(229, 231, 235);
  doc.line(130, finalY + 5, 196, finalY + 5);

  doc.setFontSize(10);
  doc.setTextColor(55, 65, 81);
  
  let yPos = finalY + 12;
  doc.text("Subtotal:", 140, yPos);
  doc.text(invoice.subtotal.toFixed(2), 196, yPos, { align: 'right' });
  
  if (invoice.totalCgst > 0) {
    yPos += 7;
    doc.text("CGST:", 140, yPos);
    doc.text(invoice.totalCgst.toFixed(2), 196, yPos, { align: 'right' });
  }
  if (invoice.totalSgst > 0) {
    yPos += 7;
    doc.text("SGST:", 140, yPos);
    doc.text(invoice.totalSgst.toFixed(2), 196, yPos, { align: 'right' });
  }
  if (invoice.totalIgst > 0) {
    yPos += 7;
    doc.text("IGST:", 140, yPos);
    doc.text(invoice.totalIgst.toFixed(2), 196, yPos, { align: 'right' });
  }
  
  doc.line(130, yPos + 4, 196, yPos + 4);
  
  yPos += 11;
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(17, 24, 39);
  doc.text("Total Amount:", 140, yPos);
  doc.text(invoice.totalAmount.toFixed(2), 196, yPos, { align: 'right' });

  // Footer
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(156, 163, 175);
  doc.text("Thank you for your business!", 105, 280, { align: 'center' });

  doc.save(`Invoice_${invoice.invoiceNumber}.pdf`);
};
