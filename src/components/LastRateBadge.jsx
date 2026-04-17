import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { getLastRate } from '../services/lastRateService';

export default function LastRateBadge({ customerId, skuId }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!customerId || !skuId) {
      setData(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setData(null);

    getLastRate(customerId, skuId)
      .then((result) => {
        if (!cancelled) {
          setData(result);
        }
      })
      .catch((err) => {
        console.warn('[LastRateBadge] Error:', err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [customerId, skuId]);

  if (!customerId || !skuId) return null;

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="small" color="#1a73e8" />
        <Text style={styles.loadingText}>Loading last rate...</Text>
      </View>
    );
  }

  if (!data || !data.rate) {
    return <Text style={styles.noRate}>No previous rate found for this customer/SKU combination</Text>;
  }

  return (
    <View style={styles.badge}>
      <Text style={styles.label}>Last rate: </Text>
      <Text style={styles.rate}>₹{parseFloat(data.rate).toFixed(2)}</Text>
      {data.invoice_date && (
        <Text style={styles.info}> on {data.invoice_date}</Text>
      )}
      {data.invoice_number && (
        <Text style={styles.info}> (#{data.invoice_number})</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    gap: 6,
  },
  loadingText: {
    fontSize: 12,
    color: '#999',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#e8f4fd',
    padding: 6,
    borderRadius: 4,
    marginTop: 4,
    flexWrap: 'wrap',
  },
  label: {
    fontSize: 12,
    color: '#666',
  },
  rate: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#1a73e8',
  },
  info: {
    fontSize: 11,
    color: '#888',
  },
  noRate: {
    fontSize: 12,
    color: '#999',
    marginTop: 4,
    fontStyle: 'italic',
  },
});
