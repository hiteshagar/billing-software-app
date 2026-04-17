import React, { useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { launchCamera } from 'react-native-image-picker';
import ImageResizer from '@bam.tech/react-native-image-resizer';
import 'react-native-get-random-values';
import { v4 as uuidv4 } from 'uuid';
import { format, parseISO } from 'date-fns';

import SearchableDropdown from '../components/SearchableDropdown';
import { ensureCameraPermission } from '../utils/permissions';
import InvoiceItemRow from '../components/InvoiceItemRow';
import {
  getCustomers,
  getSKUs,
  getTransportProviders,
  getAllSettings,
  getInvoiceById,
  saveInvoice,
  saveInvoiceItems,
  getEmployees,
} from '../database/queries';

function createEmptyItem() {
  return {
    id: uuidv4(),
    sku_id: null,
    sku_label: '',
    unit: 'meters',
    length: 0,
    pieces: 0,
    quantity: 0,
    rate: 0,
    total: 0,
    photo_local_path: null,
  };
}

export default function EditInvoiceScreen({ navigation, route }) {
  const { invoiceId } = route.params;

  const [loading, setLoading] = useState(true);
  const [customers, setCustomers] = useState([]);
  const [skus, setSkus] = useState([]);
  const [transportProviders, setTransportProviders] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [settings, setSettings] = useState({});
  const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

  // Form state
  const [customerId, setCustomerId] = useState(null);
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [invoiceDate, setInvoiceDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [transportId, setTransportId] = useState(null);
  const [supportedById, setSupportedById] = useState(null);
  const [items, setItems] = useState([]);
  const [saving, setSaving] = useState(false);

  // Track the original invoice data for the id and device_created_at
  const [originalInvoice, setOriginalInvoice] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [c, s, t, sett, invoiceData, emps] = await Promise.all([
        getCustomers(),
        getSKUs(),
        getTransportProviders(),
        getAllSettings(),
        getInvoiceById(invoiceId),
        getEmployees(),
      ]);

      if (!invoiceData) {
        Alert.alert('Error', 'Invoice not found.');
        navigation.goBack();
        return;
      }

      setCustomers(c.map((x) => ({ id: x.id, label: x.name })));
      setSkus(s);
      setTransportProviders(t.map((x) => ({ id: x.id, label: x.name })));
      setEmployees(emps);
      setSettings(sett);

      // Pre-fill form with existing invoice data
      setOriginalInvoice(invoiceData);
      setCustomerId(invoiceData.customer_id || null);

      // Strip month prefix from stored invoice number (e.g. "Apr-78" → "78")
      const storedNumber = invoiceData.invoice_number || '';
      const numberWithoutPrefix = storedNumber.replace(/^[A-Za-z]{3}-/, '');
      setInvoiceNumber(numberWithoutPrefix);

      // Parse date
      try {
        setInvoiceDate(parseISO(invoiceData.invoice_date));
      } catch {
        setInvoiceDate(new Date());
      }

      setTransportId(invoiceData.transport_provider_id || null);
      setSupportedById(invoiceData.supported_by_id || null);

      // Map existing items, ensuring they have all required fields
      const mappedItems = (invoiceData.items || []).map((item) => ({
        id: item.id || uuidv4(),
        sku_id: item.sku_id || null,
        sku_label: item.sku_code
          ? `${item.sku_code} - ${item.item_name || ''}`
          : '',
        unit: item.unit || 'meters',
        length: item.length || 0,
        pieces: item.pieces || 0,
        quantity: item.quantity || 0,
        rate: item.rate || 0,
        total: item.total || 0,
        photo_local_path: item.photo_local_path || null,
        photo_uploaded: item.photo_uploaded || 0,
        invoice_id: invoiceId,
      }));

      setItems(mappedItems.length > 0 ? mappedItems : [createEmptyItem()]);
    } catch (e) {
      Alert.alert('Error', 'Failed to load invoice: ' + e.message);
    } finally {
      setLoading(false);
    }
  };

  const totalAmount = items.reduce((sum, i) => sum + (i.total || 0), 0);

  const handlePhotoCapture = async (itemId) => {
    try {
      const granted = await ensureCameraPermission();
      if (!granted) {
        Alert.alert('Camera Permission', 'Camera access was denied.');
        return;
      }
      const result = await launchCamera({
        mediaType: 'photo',
        quality: 1,
        saveToPhotos: false,
        includeBase64: false,
      });

      if (result.didCancel || result.errorCode) {
        if (result.errorCode) {
          Alert.alert('Camera Error', result.errorMessage || 'Failed to open camera');
        }
        return;
      }

      const photo = result.assets[0];

      const compressed = await ImageResizer.createResizedImage(
        photo.uri,
        1024,
        1024,
        'JPEG',
        70
      );

      const localPath = compressed.path.replace('file://', '');

      setItems((prev) =>
        prev.map((i) =>
          i.id === itemId
            ? { ...i, photo_local_path: localPath, photo_uploaded: 0 }
            : i
        )
      );
    } catch (e) {
      Alert.alert('Error', 'Failed to capture photo: ' + e.message);
    }
  };

  const handleItemChange = (itemId, updatedItem) => {
    setItems((prev) =>
      prev.map((i) => (i.id === itemId ? updatedItem : i))
    );
  };

  const handleAddItem = () => {
    setItems((prev) => [...prev, createEmptyItem()]);
  };

  const handleRemoveItem = (itemId) => {
    if (items.length === 1) {
      Alert.alert('Cannot Remove', 'An invoice must have at least one item.');
      return;
    }
    Alert.alert('Remove Item', 'Are you sure you want to remove this item?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => setItems((prev) => prev.filter((i) => i.id !== itemId)),
      },
    ]);
  };

  const validateAndSave = async () => {
    if (!customerId) {
      Alert.alert('Validation Error', 'Please select a customer.');
      return;
    }
    if (!invoiceNumber.trim()) {
      Alert.alert('Validation Error', 'Please enter an invoice number.');
      return;
    }

    for (let idx = 0; idx < items.length; idx++) {
      const item = items[idx];
      const itemNum = idx + 1;
      if (!item.sku_id) {
        Alert.alert('Validation Error', `Please select SKU for Item ${itemNum}.`);
        return;
      }
      if (!item.quantity || item.quantity <= 0) {
        Alert.alert('Validation Error', `Please enter a valid quantity for Item ${itemNum}.`);
        return;
      }
      if (!item.rate || item.rate <= 0) {
        Alert.alert('Validation Error', `Please enter a rate for Item ${itemNum}.`);
        return;
      }
      if (!item.photo_local_path) {
        Alert.alert('Validation Error', `Please take a photo for Item ${itemNum}.`);
        return;
      }
    }

    setSaving(true);
    try {
      const now = new Date().toISOString();
      const invoicePrefix = MONTHS[invoiceDate.getMonth()] + '-';
      const fullInvoiceNumber = invoicePrefix + invoiceNumber.trim();

      const invoice = {
        id: originalInvoice.id,
        invoice_number: fullInvoiceNumber,
        customer_id: customerId,
        transport_provider_id: transportId || null,
        invoice_date: format(invoiceDate, 'yyyy-MM-dd'),
        total_amount: totalAmount,
        status: originalInvoice.status || 'active',
        device_created_at: originalInvoice.device_created_at,
        updated_at: now,
        sync_status: 'pending', // Mark as pending sync after edit
        created_by_id: originalInvoice.created_by_id || null,
        supported_by_id: supportedById || null,
      };

      await saveInvoice(invoice);
      await saveInvoiceItems(
        items.map((item) => ({
          ...item,
          invoice_id: originalInvoice.id,
          updated_at: now,
          // Preserve photo_uploaded=0 if photo was re-taken
        }))
      );

      Alert.alert('Success', `Invoice ${fullInvoiceNumber} updated successfully.`, [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (e) {
      Alert.alert('Error', 'Failed to update invoice: ' + e.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#1a73e8" />
        <Text style={styles.loadingText}>Loading invoice...</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.scrollContent}
    >
      {/* Invoice Details Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Invoice Details</Text>

        <Text style={styles.label}>Customer *</Text>
        <SearchableDropdown
          items={customers}
          onSelect={(i) => setCustomerId(i.id)}
          selectedId={customerId}
          placeholder="Select customer..."
        />

        <Text style={styles.label}>Invoice Number *</Text>
        <View style={styles.invoiceNumberRow}>
          <View style={styles.prefixBox}>
            <Text style={styles.prefixText}>
              {MONTHS[invoiceDate.getMonth()] + '-'}
            </Text>
          </View>
          <TextInput
            style={[styles.input, styles.invoiceInput]}
            value={invoiceNumber}
            onChangeText={setInvoiceNumber}
            placeholder="Enter number..."
            placeholderTextColor="#bbb"
            keyboardType="default"
            autoCapitalize="characters"
          />
        </View>

        <Text style={styles.label}>Invoice Date *</Text>
        <TouchableOpacity
          style={styles.dateBtn}
          onPress={() => setShowDatePicker(true)}
        >
          <Text style={styles.dateBtnText}>{format(invoiceDate, 'dd/MM/yyyy')}</Text>
          <Text style={styles.dateBtnIcon}>📅</Text>
        </TouchableOpacity>
        {showDatePicker && (
          <DateTimePicker
            value={invoiceDate}
            mode="date"
            display="default"
            onChange={(event, date) => {
              setShowDatePicker(false);
              if (date) setInvoiceDate(date);
            }}
          />
        )}

        <Text style={styles.label}>Transport Provider (optional)</Text>
        <SearchableDropdown
          items={transportProviders}
          onSelect={(i) => setTransportId(i.id)}
          selectedId={transportId}
          placeholder="Select transport provider..."
        />
        {transportId && (
          <TouchableOpacity
            onPress={() => setTransportId(null)}
            style={styles.clearBtn}
          >
            <Text style={styles.clearBtnText}>✕ Clear transport</Text>
          </TouchableOpacity>
        )}

        <Text style={styles.label}>Supported By (optional)</Text>
        <SearchableDropdown
          items={employees.map((e) => ({ id: e.id, label: `${e.employee_id} - ${e.name}` }))}
          onSelect={(i) => setSupportedById(i.id)}
          selectedId={supportedById}
          placeholder="Select supporting employee..."
        />
        {supportedById && (
          <TouchableOpacity
            onPress={() => setSupportedById(null)}
            style={styles.clearBtn}
          >
            <Text style={styles.clearBtnText}>✕ Clear supported by</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Items Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Items ({items.length})</Text>
        {items.map((item) => (
          <InvoiceItemRow
            key={item.id}
            item={item}
            onChange={(updated) => handleItemChange(item.id, updated)}
            onRemove={() => handleRemoveItem(item.id)}
            customerId={customerId}
            skus={skus}
            onPhotoCapture={handlePhotoCapture}
          />
        ))}
        <TouchableOpacity style={styles.addItemBtn} onPress={handleAddItem}>
          <Text style={styles.addItemText}>+ Add Another Item</Text>
        </TouchableOpacity>
      </View>

      {/* Total */}
      <View style={styles.totalSection}>
        <Text style={styles.totalLabel}>Invoice Total:</Text>
        <Text style={styles.totalAmount}>₹{totalAmount.toFixed(2)}</Text>
      </View>

      {/* Update Button */}
      <TouchableOpacity
        style={[styles.saveBtn, saving && styles.saveBtnDisabled]}
        onPress={validateAndSave}
        disabled={saving}
      >
        {saving ? (
          <View style={styles.savingRow}>
            <ActivityIndicator size="small" color="#fff" />
            <Text style={styles.saveBtnText}>  Updating...</Text>
          </View>
        ) : (
          <Text style={styles.saveBtnText}>Update Invoice</Text>
        )}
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
  section: {
    backgroundColor: '#fff',
    margin: 12,
    borderRadius: 8,
    padding: 16,
    elevation: 1,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#222',
    marginBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
    paddingBottom: 8,
  },
  label: {
    fontSize: 13,
    color: '#555',
    marginTop: 12,
    marginBottom: 4,
    fontWeight: '500',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 6,
    padding: 10,
    fontSize: 15,
    backgroundColor: '#fff',
    color: '#333',
  },
  invoiceNumberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  prefixBox: {
    backgroundColor: '#e8f4fd',
    borderWidth: 1,
    borderColor: '#a0c4ff',
    borderRadius: 6,
    padding: 10,
    minWidth: 60,
    alignItems: 'center',
  },
  prefixText: {
    fontSize: 15,
    color: '#1a73e8',
    fontWeight: 'bold',
  },
  invoiceInput: {
    flex: 1,
  },
  dateBtn: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 6,
    padding: 12,
    backgroundColor: '#fff',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dateBtnText: {
    fontSize: 15,
    color: '#333',
  },
  dateBtnIcon: {
    fontSize: 16,
  },
  clearBtn: {
    marginTop: 6,
    alignSelf: 'flex-start',
  },
  clearBtnText: {
    color: '#e53935',
    fontSize: 13,
  },
  addItemBtn: {
    borderWidth: 2,
    borderColor: '#1a73e8',
    borderStyle: 'dashed',
    borderRadius: 6,
    padding: 14,
    alignItems: 'center',
    marginTop: 8,
    backgroundColor: '#f8fbff',
  },
  addItemText: {
    color: '#1a73e8',
    fontWeight: 'bold',
    fontSize: 15,
  },
  totalSection: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    backgroundColor: '#fff',
    marginHorizontal: 12,
    borderRadius: 8,
    padding: 16,
    elevation: 1,
    gap: 12,
  },
  totalLabel: {
    fontSize: 16,
    color: '#555',
    fontWeight: '500',
  },
  totalAmount: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1a73e8',
  },
  saveBtn: {
    backgroundColor: '#e65100',
    margin: 12,
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    elevation: 2,
  },
  saveBtnDisabled: {
    backgroundColor: '#f0a070',
  },
  saveBtnText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 17,
  },
  savingRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
