import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  Alert,
  RefreshControl,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { getInvoices, updateInvoiceStatus } from '../database/queries';
import { runSync } from '../services/syncService';

export default function InvoiceListScreen({ navigation }) {
  const [invoices, setInvoices] = useState([]);
  const [search, setSearch] = useState('');
  const [syncing, setSyncing] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const loadInvoices = async () => {
    try {
      const data = await getInvoices();
      setInvoices(data);
    } catch (e) {
      console.error('[InvoiceList] Failed to load invoices:', e.message);
    }
  };

  // Reload list every time the screen comes into focus
  useFocusEffect(
    useCallback(() => {
      loadInvoices();
    }, [])
  );

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadInvoices();
    setRefreshing(false);
  };

  const handleSync = async () => {
    setSyncing(true);
    try {
      const result = await runSync();
      if (result.success) {
        await loadInvoices(); // Reload after sync
        Alert.alert('Sync Complete', 'All data has been synced successfully.');
      } else {
        Alert.alert(
          'Sync Failed',
          result.reason === 'offline'
            ? 'No internet connection. Please check your network and try again.'
            : `Sync failed: ${result.reason}`
        );
      }
    } finally {
      setSyncing(false);
    }
  };

  const handleDelete = (invoice) => {
    Alert.alert(
      'Delete Invoice',
      `Are you sure you want to delete Invoice ${invoice.invoice_number}?\n\nThis action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await updateInvoiceStatus(invoice.id, 'deleted');
              await loadInvoices();
            } catch (e) {
              Alert.alert('Error', 'Failed to delete invoice: ' + e.message);
            }
          },
        },
      ]
    );
  };

  const filtered = invoices.filter((inv) => {
    const q = search.toLowerCase();
    return (
      inv.invoice_number.toLowerCase().includes(q) ||
      (inv.customer_name || '').toLowerCase().includes(q)
    );
  });

  const renderItem = ({ item }) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => navigation.navigate('ViewInvoice', { invoiceId: item.id })}
      activeOpacity={0.7}
    >
      <View style={styles.cardLeft}>
        <Text style={styles.invoiceNumber}>{item.invoice_number}</Text>
        <Text style={styles.customerName}>
          {item.customer_name || 'Unknown Customer'}
        </Text>
        <Text style={styles.date}>{item.invoice_date}</Text>
        <View style={styles.syncBadge}>
          <Text
            style={[
              styles.syncBadgeText,
              item.sync_status === 'synced'
                ? styles.syncedText
                : styles.pendingText,
            ]}
          >
            {item.sync_status === 'synced' ? '✓ Synced' : '⏳ Pending sync'}
          </Text>
        </View>
      </View>
      <View style={styles.cardRight}>
        <Text style={styles.amount}>
          ₹{parseFloat(item.total_amount || 0).toFixed(2)}
        </Text>
        <View style={styles.actions}>
          <TouchableOpacity
            onPress={() =>
              navigation.navigate('EditInvoice', { invoiceId: item.id })
            }
            style={styles.editBtn}
          >
            <Text style={styles.editText}>Edit</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => handleDelete(item)}
            style={styles.deleteBtn}
          >
            <Text style={styles.deleteText}>Delete</Text>
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <TextInput
          style={styles.search}
          placeholder="Search by invoice # or customer..."
          placeholderTextColor="#999"
          value={search}
          onChangeText={setSearch}
          returnKeyType="search"
        />
        <TouchableOpacity
          style={[styles.syncBtn, syncing && styles.syncBtnActive]}
          onPress={handleSync}
          disabled={syncing}
        >
          <Text style={styles.syncText}>{syncing ? 'Syncing...' : '⟳ Sync'}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.newBtn}
          onPress={() => navigation.navigate('CreateInvoice')}
        >
          <Text style={styles.newText}>+ New Invoice</Text>
        </TouchableOpacity>
      </View>

      {/* Summary Bar */}
      {invoices.length > 0 && (
        <View style={styles.summaryBar}>
          <Text style={styles.summaryText}>
            {filtered.length} of {invoices.length} invoice
            {invoices.length !== 1 ? 's' : ''}
          </Text>
          <Text style={styles.summaryText}>
            Total: ₹
            {filtered
              .reduce((sum, i) => sum + parseFloat(i.total_amount || 0), 0)
              .toFixed(2)}
          </Text>
        </View>
      )}

      {/* Invoice List */}
      <FlatList
        data={filtered}
        keyExtractor={(i) => i.id}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyTitle}>
              {search ? 'No invoices match your search' : 'No invoices yet'}
            </Text>
            {!search && (
              <Text style={styles.emptySubtitle}>
                Tap "+ New Invoice" to create your first invoice
              </Text>
            )}
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  topBar: {
    flexDirection: 'row',
    padding: 12,
    gap: 8,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  search: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 6,
    padding: 10,
    fontSize: 14,
    color: '#333',
    backgroundColor: '#f9f9f9',
  },
  syncBtn: {
    backgroundColor: '#f0f0f0',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  syncBtnActive: {
    backgroundColor: '#e8f4fd',
    borderColor: '#1a73e8',
  },
  syncText: {
    fontSize: 14,
    color: '#555',
    fontWeight: '500',
  },
  newBtn: {
    backgroundColor: '#1a73e8',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 6,
  },
  newText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14,
  },
  summaryBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 6,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  summaryText: {
    fontSize: 12,
    color: '#888',
  },
  list: {
    padding: 12,
    paddingBottom: 24,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 14,
    marginBottom: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    elevation: 1,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
  },
  cardLeft: {
    flex: 1,
    marginRight: 12,
  },
  invoiceNumber: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#222',
  },
  customerName: {
    fontSize: 14,
    color: '#555',
    marginTop: 2,
  },
  date: {
    fontSize: 12,
    color: '#999',
    marginTop: 2,
  },
  syncBadge: {
    marginTop: 6,
  },
  syncBadgeText: {
    fontSize: 11,
  },
  syncedText: {
    color: '#43a047',
  },
  pendingText: {
    color: '#f57c00',
  },
  cardRight: {
    alignItems: 'flex-end',
    flexShrink: 0,
  },
  amount: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1a73e8',
  },
  actions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  editBtn: {
    backgroundColor: '#e8f4fd',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 5,
  },
  editText: {
    color: '#1a73e8',
    fontSize: 13,
    fontWeight: '500',
  },
  deleteBtn: {
    backgroundColor: '#fdecea',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 5,
  },
  deleteText: {
    color: '#e53935',
    fontSize: 13,
    fontWeight: '500',
  },
  emptyContainer: {
    alignItems: 'center',
    paddingTop: 80,
    paddingHorizontal: 32,
  },
  emptyTitle: {
    fontSize: 18,
    color: '#999',
    textAlign: 'center',
    fontWeight: '500',
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#bbb',
    textAlign: 'center',
    marginTop: 8,
  },
});
