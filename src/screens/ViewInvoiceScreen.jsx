import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Image,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { getInvoiceById, getAllSettings, getEmployees } from '../database/queries';
import { generateInvoicePDF } from '../utils/pdf';
import { shareViaWhatsApp, shareViaEmail } from '../utils/share';

export default function ViewInvoiceScreen({ navigation, route }) {
  const { invoiceId } = route.params;

  const [invoice, setInvoice] = useState(null);
  const [settings, setSettings] = useState({});
  const [loading, setLoading] = useState(true);
  const [sharingWhatsApp, setSharingWhatsApp] = useState(false);
  const [sharingEmail, setSharingEmail] = useState(false);
  const [createdByName, setCreatedByName] = useState('');
  const [supportedByName, setSupportedByName] = useState('');

  const loadData = async () => {
    try {
      setLoading(true);
      const [inv, sett, emps] = await Promise.all([
        getInvoiceById(invoiceId),
        getAllSettings(),
        getEmployees(),
      ]);

      if (!inv) {
        Alert.alert('Error', 'Invoice not found.');
        navigation.goBack();
        return;
      }

      setInvoice(inv);
      setSettings(sett);

      // Resolve employee names
      const empMap = {};
      emps.forEach((e) => { empMap[e.id] = e.name; });
      setCreatedByName(inv.created_by_id ? empMap[inv.created_by_id] || '' : '');
      setSupportedByName(inv.supported_by_id ? empMap[inv.supported_by_id] || '' : '');

      // Update the navigation title with invoice number
      navigation.setOptions({ title: `Invoice ${inv.invoice_number}` });
    } catch (e) {
      Alert.alert('Error', 'Failed to load invoice: ' + e.message);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [invoiceId])
  );

  const handleShareWhatsApp = async () => {
    setSharingWhatsApp(true);
    try {
      const pdfPath = await generateInvoicePDF(
        invoice,
        invoice.items || [],
        invoice.customer_name,
        invoice.transport_name,
        createdByName,
        supportedByName
      );
      await shareViaWhatsApp(pdfPath, invoice.invoice_number);
    } catch (e) {
      if (e.message && e.message.includes('User did not share')) {
        return;
      }
      Alert.alert('Share Error', 'Failed to share via WhatsApp: ' + e.message);
    } finally {
      setSharingWhatsApp(false);
    }
  };

  const handleShareEmail = async () => {
    setSharingEmail(true);
    try {
      const pdfPath = await generateInvoicePDF(
        invoice,
        invoice.items || [],
        invoice.customer_name,
        invoice.transport_name,
        createdByName,
        supportedByName
      );
      await shareViaEmail(
        pdfPath,
        invoice.invoice_number,
        settings.accountant_email || ''
      );
    } catch (e) {
      if (e.message && e.message.includes('User did not share')) {
        return;
      }
      Alert.alert('Share Error', 'Failed to share via email: ' + e.message);
    } finally {
      setSharingEmail(false);
    }
  };

  const formatQtyDisplay = (item) => {
    if (item.unit === 'meters') {
      return `${item.length || 0} × ${item.pieces || 0} = ${item.quantity || 0} mtrs`;
    }
    return `${item.quantity || 0} pcs`;
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#1a73e8" />
        <Text style={styles.loadingText}>Loading invoice...</Text>
      </View>
    );
  }

  if (!invoice) return null;

  const items = invoice.items || [];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
    >
      {/* Invoice Header Card */}
      <View style={styles.headerCard}>
        <View style={styles.headerTop}>
          <View>
            <Text style={styles.companyName}>OM SHREE TEXTILES</Text>
            <Text style={styles.companyAddress}>214/16, J.B. Street, Kolkata-7</Text>
            <Text style={styles.companyGstin}>GSTIN: 19AAGFO2992P1ZD</Text>
          </View>
          <View style={styles.invoiceBadge}>
            <Text style={styles.invoiceBadgeLabel}>INVOICE</Text>
            <Text style={styles.invoiceBadgeNumber}>{invoice.invoice_number}</Text>
          </View>
        </View>

        <View style={styles.divider} />

        <View style={styles.metaRow}>
          <View style={styles.metaBlock}>
            <Text style={styles.metaLabel}>Date</Text>
            <Text style={styles.metaValue}>{invoice.invoice_date}</Text>
          </View>
          <View style={styles.metaBlock}>
            <Text style={styles.metaLabel}>Customer</Text>
            <Text style={styles.metaValue}>
              {invoice.customer_name || 'N/A'}
            </Text>
          </View>
          {invoice.transport_name && (
            <View style={styles.metaBlock}>
              <Text style={styles.metaLabel}>Transport</Text>
              <Text style={styles.metaValue}>{invoice.transport_name}</Text>
            </View>
          )}
          <View style={styles.metaBlock}>
            <Text style={styles.metaLabel}>Sync Status</Text>
            <Text
              style={[
                styles.metaValue,
                invoice.sync_status === 'synced'
                  ? styles.syncedText
                  : styles.pendingText,
              ]}
            >
              {invoice.sync_status === 'synced' ? '✓ Synced' : '⏳ Pending'}
            </Text>
          </View>
          <View style={styles.metaBlock}>
            <Text style={styles.metaLabel}>Created By</Text>
            <Text style={styles.metaValue}>{createdByName || 'N/A'}</Text>
          </View>
          <View style={styles.metaBlock}>
            <Text style={styles.metaLabel}>Supported By</Text>
            <Text style={styles.metaValue}>{supportedByName || 'N/A'}</Text>
          </View>
        </View>
      </View>

      {/* Items Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Items ({items.length})</Text>

        {/* Table Header */}
        <View style={styles.tableHeader}>
          <Text style={[styles.thCell, styles.cellNo]}>#</Text>
          <Text style={[styles.thCell, styles.cellSku]}>SKU / Description</Text>
          <Text style={[styles.thCell, styles.cellQty]}>Quantity</Text>
          <Text style={[styles.thCell, styles.cellRate]}>Rate</Text>
          <Text style={[styles.thCell, styles.cellAmount]}>Amount</Text>
        </View>

        {items.map((item, index) => (
          <View key={item.id} style={styles.tableRow}>
            <Text style={[styles.tdCell, styles.cellNo]}>{index + 1}</Text>
            <View style={[styles.tdCellView, styles.cellSku]}>
              <Text style={styles.skuCode}>{item.sku_code || 'N/A'}</Text>
              {item.item_name && (
                <Text style={styles.itemName}>{item.item_name}</Text>
              )}
              {item.photo_local_path ? (
                <Image
                  source={{ uri: 'file://' + item.photo_local_path }}
                  style={styles.thumbnail}
                  resizeMode="cover"
                />
              ) : null}
            </View>
            <Text style={[styles.tdCell, styles.cellQty]}>
              {formatQtyDisplay(item)}
            </Text>
            <Text style={[styles.tdCell, styles.cellRate]}>
              ₹{parseFloat(item.rate || 0).toFixed(2)}
            </Text>
            <Text style={[styles.tdCell, styles.cellAmount, styles.amountText]}>
              ₹{parseFloat(item.total || 0).toFixed(2)}
            </Text>
          </View>
        ))}

        {/* Total Row */}
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>GRAND TOTAL</Text>
          <Text style={styles.totalAmount}>
            ₹{parseFloat(invoice.total_amount || 0).toFixed(2)}
          </Text>
        </View>
      </View>

      {/* Share Section */}
      <View style={styles.shareSection}>
        <Text style={styles.shareSectionTitle}>Share Invoice PDF</Text>
        <View style={styles.shareButtons}>
          <TouchableOpacity
            style={[styles.shareBtn, styles.whatsappBtn, sharingWhatsApp && styles.shareBtnDisabled]}
            onPress={handleShareWhatsApp}
            disabled={sharingWhatsApp || sharingEmail}
          >
            {sharingWhatsApp ? (
              <View style={styles.shareLoadingRow}>
                <ActivityIndicator size="small" color="#fff" />
                <Text style={styles.shareBtnText}>  Generating PDF...</Text>
              </View>
            ) : (
              <Text style={styles.shareBtnText}>📱  Share via WhatsApp</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.shareBtn, styles.emailBtn, sharingEmail && styles.shareBtnDisabled]}
            onPress={handleShareEmail}
            disabled={sharingWhatsApp || sharingEmail}
          >
            {sharingEmail ? (
              <View style={styles.shareLoadingRow}>
                <ActivityIndicator size="small" color="#fff" />
                <Text style={styles.shareBtnText}>  Generating PDF...</Text>
              </View>
            ) : (
              <Text style={styles.shareBtnText}>
                ✉️  Share via Email
                {settings.accountant_email ? ` (${settings.accountant_email})` : ''}
              </Text>
            )}
          </TouchableOpacity>
        </View>
        <Text style={styles.shareHint}>
          A PDF will be generated and shared. PDF is saved to your Documents folder.
        </Text>
      </View>

      {/* Edit Button */}
      <TouchableOpacity
        style={styles.editBtn}
        onPress={() => navigation.navigate('EditInvoice', { invoiceId })}
      >
        <Text style={styles.editBtnText}>Edit Invoice</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  scrollContent: {
    paddingBottom: 40,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 16,
    color: '#888',
  },
  headerCard: {
    backgroundColor: '#fff',
    margin: 12,
    borderRadius: 8,
    padding: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  companyName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111',
  },
  companyAddress: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  companyGstin: {
    fontSize: 11,
    color: '#888',
    marginTop: 2,
  },
  invoiceBadge: {
    alignItems: 'flex-end',
  },
  invoiceBadgeLabel: {
    fontSize: 11,
    color: '#999',
    letterSpacing: 1,
  },
  invoiceBadgeNumber: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1a73e8',
  },
  divider: {
    height: 1,
    backgroundColor: '#eee',
    marginVertical: 12,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  metaBlock: {
    minWidth: 120,
  },
  metaLabel: {
    fontSize: 11,
    color: '#999',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  metaValue: {
    fontSize: 14,
    color: '#222',
    fontWeight: '500',
    marginTop: 2,
  },
  syncedText: {
    color: '#43a047',
  },
  pendingText: {
    color: '#f57c00',
  },
  section: {
    backgroundColor: '#fff',
    marginHorizontal: 12,
    marginBottom: 12,
    borderRadius: 8,
    padding: 16,
    elevation: 1,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#f0f0f0',
    borderRadius: 4,
    paddingVertical: 8,
    paddingHorizontal: 4,
    marginBottom: 2,
  },
  thCell: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#444',
    textTransform: 'uppercase',
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 10,
    paddingHorizontal: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
    alignItems: 'flex-start',
  },
  tdCell: {
    fontSize: 13,
    color: '#333',
  },
  tdCellView: {
    // For cells with sub-items (like SKU cell)
  },
  cellNo: {
    width: 28,
    textAlign: 'center',
  },
  cellSku: {
    flex: 2,
    paddingRight: 8,
  },
  cellQty: {
    flex: 1.5,
    paddingRight: 4,
    fontSize: 12,
  },
  cellRate: {
    flex: 1,
    textAlign: 'right',
    paddingRight: 8,
  },
  cellAmount: {
    flex: 1,
    textAlign: 'right',
  },
  skuCode: {
    fontSize: 13,
    fontWeight: '600',
    color: '#222',
  },
  itemName: {
    fontSize: 11,
    color: '#888',
    marginTop: 1,
  },
  amountText: {
    fontWeight: '600',
    color: '#1a73e8',
  },
  thumbnail: {
    width: 56,
    height: 56,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#ddd',
    marginTop: 6,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#e8f4fd',
    borderRadius: 6,
    padding: 12,
    marginTop: 8,
  },
  totalLabel: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#333',
    letterSpacing: 0.5,
  },
  totalAmount: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1a73e8',
  },
  shareSection: {
    backgroundColor: '#fff',
    marginHorizontal: 12,
    marginBottom: 12,
    borderRadius: 8,
    padding: 16,
    elevation: 1,
  },
  shareSectionTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
  },
  shareButtons: {
    gap: 10,
  },
  shareBtn: {
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  whatsappBtn: {
    backgroundColor: '#25d366',
  },
  emailBtn: {
    backgroundColor: '#ea4335',
  },
  shareBtnDisabled: {
    opacity: 0.6,
  },
  shareBtnText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 15,
  },
  shareLoadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  shareHint: {
    fontSize: 11,
    color: '#aaa',
    marginTop: 8,
    textAlign: 'center',
  },
  editBtn: {
    backgroundColor: '#e65100',
    marginHorizontal: 12,
    marginBottom: 12,
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
    elevation: 1,
  },
  editBtnText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 15,
  },
});
