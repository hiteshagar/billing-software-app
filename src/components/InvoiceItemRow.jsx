import React from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Image,
  Switch,
} from 'react-native';
import SearchableDropdown from './SearchableDropdown';
import LastRateBadge from './LastRateBadge';

export default function InvoiceItemRow({
  item,
  onChange,
  onRemove,
  customerId,
  skus = [],
  onPhotoCapture,
}) {
  const skuItems = skus.map((s) => ({
    id: s.id,
    label: `${s.code} - ${s.item_name}`,
  }));

  const isMeters = item.unit === 'meters';

  const handleSKUSelect = (selected) => {
    onChange({ ...item, sku_id: selected.id, sku_label: selected.label });
  };

  const handleLengthChange = (val) => {
    const length = parseFloat(val) || 0;
    const pieces = item.pieces || 0;
    const quantity = isMeters
      ? parseFloat((length * pieces).toFixed(2))
      : item.quantity;
    const total = parseFloat((quantity * (item.rate || 0)).toFixed(2));
    onChange({ ...item, length, quantity, total });
  };

  const handlePiecesChange = (val) => {
    const pieces = parseInt(val, 10) || 0;
    const length = item.length || 0;
    const quantity = isMeters
      ? parseFloat((length * pieces).toFixed(2))
      : item.quantity;
    const total = parseFloat((quantity * (item.rate || 0)).toFixed(2));
    onChange({ ...item, pieces, quantity, total });
  };

  const handleQuantityChange = (val) => {
    const quantity = parseFloat(val) || 0;
    const total = parseFloat((quantity * (item.rate || 0)).toFixed(2));
    onChange({ ...item, quantity, total });
  };

  const handleRateChange = (val) => {
    const rate = parseFloat(val) || 0;
    const total = parseFloat(((item.quantity || 0) * rate).toFixed(2));
    onChange({ ...item, rate, total });
  };

  const handleUnitToggle = (isMetersNow) => {
    onChange({
      ...item,
      unit: isMetersNow ? 'meters' : 'pieces',
      quantity: 0,
      length: 0,
      pieces: 0,
      total: 0,
    });
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Item</Text>
        <TouchableOpacity onPress={onRemove} style={styles.removeBtn}>
          <Text style={styles.removeText}>✕ Remove</Text>
        </TouchableOpacity>
      </View>

      {/* SKU Dropdown */}
      <Text style={styles.label}>SKU Code *</Text>
      <SearchableDropdown
        items={skuItems}
        onSelect={handleSKUSelect}
        selectedId={item.sku_id}
        placeholder="Select SKU..."
      />

      {/* Unit Toggle */}
      <View style={styles.unitRow}>
        <Text style={styles.label}>Unit: </Text>
        <Text style={[styles.unitLabel, !isMeters && styles.activeUnit]}>Pieces</Text>
        <Switch
          value={isMeters}
          onValueChange={handleUnitToggle}
          trackColor={{ false: '#ccc', true: '#a0c4ff' }}
          thumbColor={isMeters ? '#1a73e8' : '#888'}
        />
        <Text style={[styles.unitLabel, isMeters && styles.activeUnit]}>Meters</Text>
      </View>

      {/* Quantity Fields */}
      {isMeters ? (
        <View style={styles.metersRow}>
          <View style={styles.metersField}>
            <Text style={styles.label}>Length (m)</Text>
            <TextInput
              style={styles.input}
              keyboardType="decimal-pad"
              value={item.length ? String(item.length) : ''}
              onChangeText={handleLengthChange}
              placeholder="0"
              placeholderTextColor="#bbb"
            />
          </View>
          <Text style={styles.multiply}>×</Text>
          <View style={styles.metersField}>
            <Text style={styles.label}>Pieces</Text>
            <TextInput
              style={styles.input}
              keyboardType="number-pad"
              value={item.pieces ? String(item.pieces) : ''}
              onChangeText={handlePiecesChange}
              placeholder="0"
              placeholderTextColor="#bbb"
            />
          </View>
          <Text style={styles.multiply}>=</Text>
          <View style={styles.metersField}>
            <Text style={styles.label}>Total (mtrs)</Text>
            <TextInput
              style={[styles.input, styles.readOnly]}
              value={item.quantity ? String(item.quantity) : '0'}
              editable={false}
            />
          </View>
        </View>
      ) : (
        <View>
          <Text style={styles.label}>Quantity (pcs)</Text>
          <TextInput
            style={styles.input}
            keyboardType="number-pad"
            value={item.quantity ? String(item.quantity) : ''}
            onChangeText={handleQuantityChange}
            placeholder="0"
            placeholderTextColor="#bbb"
          />
        </View>
      )}

      {/* Rate */}
      <Text style={styles.label}>Rate (₹) *</Text>
      <TextInput
        style={styles.input}
        keyboardType="decimal-pad"
        value={item.rate ? String(item.rate) : ''}
        onChangeText={handleRateChange}
        placeholder="0.00"
        placeholderTextColor="#bbb"
      />

      {/* Last Rate Badge */}
      {item.sku_id && (
        <LastRateBadge customerId={customerId} skuId={item.sku_id} />
      )}

      {/* Item Total */}
      <View style={styles.totalRow}>
        <Text style={styles.totalLabel}>Item Total:</Text>
        <Text style={styles.totalValue}>₹{(item.total || 0).toFixed(2)}</Text>
      </View>

      {/* Photo Section */}
      <View style={styles.photoSection}>
        <Text style={styles.label}>Photo * (Camera only)</Text>
        {item.photo_local_path ? (
          <View style={styles.photoRow}>
            <Image
              source={{ uri: 'file://' + item.photo_local_path }}
              style={styles.thumbnail}
              resizeMode="cover"
            />
            <TouchableOpacity
              onPress={() => onPhotoCapture(item.id)}
              style={styles.retakeBtn}
            >
              <Text style={styles.retakeText}>Retake Photo</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity
            onPress={() => onPhotoCapture(item.id)}
            style={styles.cameraBtn}
          >
            <Text style={styles.cameraBtnText}>📷  Take Photo</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#f9f9f9',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  title: {
    fontWeight: 'bold',
    fontSize: 15,
    color: '#333',
  },
  removeBtn: {
    padding: 4,
  },
  removeText: {
    color: '#e53935',
    fontSize: 13,
  },
  label: {
    fontSize: 13,
    color: '#555',
    marginTop: 8,
    marginBottom: 4,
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
  readOnly: {
    backgroundColor: '#f0f0f0',
    color: '#666',
  },
  unitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    gap: 4,
  },
  unitLabel: {
    fontSize: 14,
    color: '#aaa',
    marginHorizontal: 4,
  },
  activeUnit: {
    color: '#333',
    fontWeight: 'bold',
  },
  metersRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 6,
    marginTop: 4,
  },
  metersField: {
    flex: 1,
  },
  multiply: {
    fontSize: 20,
    color: '#666',
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#eee',
    gap: 8,
  },
  totalLabel: {
    fontSize: 14,
    color: '#555',
  },
  totalValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  photoSection: {
    marginTop: 10,
  },
  photoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 4,
  },
  thumbnail: {
    width: 80,
    height: 80,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#ccc',
  },
  retakeBtn: {
    padding: 10,
    backgroundColor: '#f5f5f5',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#ccc',
  },
  retakeText: {
    color: '#555',
    fontSize: 13,
  },
  cameraBtn: {
    backgroundColor: '#1a73e8',
    padding: 14,
    borderRadius: 6,
    alignItems: 'center',
    marginTop: 4,
  },
  cameraBtnText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 15,
  },
});
