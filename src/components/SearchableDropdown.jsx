import React, { useState, useMemo } from 'react';
import {
  View,
  TextInput,
  FlatList,
  TouchableOpacity,
  Text,
  Modal,
  StyleSheet,
  SafeAreaView,
  StatusBar,
} from 'react-native';

export default function SearchableDropdown({
  items = [],
  onSelect,
  selectedId,
  placeholder,
  disabled = false,
}) {
  const [visible, setVisible] = useState(false);
  const [search, setSearch] = useState('');

  const selectedItem = items.find((i) => i.id === selectedId);

  const filtered = useMemo(() => {
    if (!search.trim()) return items;
    const lower = search.toLowerCase();
    return items.filter((i) => i.label.toLowerCase().includes(lower));
  }, [items, search]);

  const handleOpen = () => {
    if (!disabled) {
      setSearch('');
      setVisible(true);
    }
  };

  const handleClose = () => {
    setVisible(false);
    setSearch('');
  };

  const handleSelect = (item) => {
    onSelect(item);
    handleClose();
  };

  return (
    <View>
      <TouchableOpacity
        style={[styles.trigger, disabled && styles.triggerDisabled]}
        onPress={handleOpen}
        activeOpacity={disabled ? 1 : 0.7}
      >
        <Text
          style={selectedItem ? styles.selectedText : styles.placeholder}
          numberOfLines={1}
        >
          {selectedItem ? selectedItem.label : placeholder || 'Select...'}
        </Text>
        <Text style={styles.arrow}>{disabled ? '' : '▼'}</Text>
      </TouchableOpacity>

      <Modal
        visible={visible}
        animationType="slide"
        onRequestClose={handleClose}
        statusBarTranslucent
      >
        <SafeAreaView style={styles.modal}>
          <StatusBar barStyle="dark-content" backgroundColor="#fff" />

          {/* Modal header with search */}
          <View style={styles.modalHeader}>
            <TextInput
              style={styles.searchInput}
              placeholder="Search..."
              placeholderTextColor="#999"
              value={search}
              onChangeText={setSearch}
              autoFocus
              returnKeyType="search"
            />
            <TouchableOpacity onPress={handleClose} style={styles.cancelBtn}>
              <Text style={styles.cancel}>Cancel</Text>
            </TouchableOpacity>
          </View>

          {/* Results count */}
          <Text style={styles.resultsCount}>
            {filtered.length} result{filtered.length !== 1 ? 's' : ''}
          </Text>

          {/* List */}
          <FlatList
            data={filtered}
            keyExtractor={(i) => i.id}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={[
                  styles.item,
                  item.id === selectedId && styles.itemSelected,
                ]}
                onPress={() => handleSelect(item)}
              >
                <Text
                  style={[
                    styles.itemText,
                    item.id === selectedId && styles.itemTextSelected,
                  ]}
                >
                  {item.label}
                </Text>
                {item.id === selectedId && (
                  <Text style={styles.checkmark}>✓</Text>
                )}
              </TouchableOpacity>
            )}
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyText}>No results found</Text>
              </View>
            }
            keyboardShouldPersistTaps="handled"
          />
        </SafeAreaView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  trigger: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 6,
    padding: 12,
    backgroundColor: '#fff',
    minHeight: 48,
  },
  triggerDisabled: {
    backgroundColor: '#f5f5f5',
    borderColor: '#e0e0e0',
  },
  selectedText: {
    flex: 1,
    fontSize: 16,
    color: '#333',
    marginRight: 8,
  },
  placeholder: {
    flex: 1,
    fontSize: 16,
    color: '#999',
    marginRight: 8,
  },
  arrow: {
    color: '#666',
    fontSize: 12,
  },
  modal: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  searchInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 6,
    padding: 10,
    fontSize: 16,
    backgroundColor: '#fff',
    marginRight: 10,
    color: '#333',
  },
  cancelBtn: {
    paddingHorizontal: 4,
    paddingVertical: 8,
  },
  cancel: {
    color: '#1a73e8',
    fontSize: 16,
    fontWeight: '500',
  },
  resultsCount: {
    fontSize: 12,
    color: '#999',
    paddingHorizontal: 16,
    paddingVertical: 6,
    backgroundColor: '#f5f5f5',
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    backgroundColor: '#fff',
  },
  itemSelected: {
    backgroundColor: '#e8f4fd',
  },
  itemText: {
    fontSize: 16,
    color: '#333',
    flex: 1,
  },
  itemTextSelected: {
    color: '#1a73e8',
    fontWeight: '500',
  },
  checkmark: {
    color: '#1a73e8',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  emptyContainer: {
    padding: 32,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 15,
    color: '#999',
  },
});
