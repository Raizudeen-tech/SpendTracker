import React, { useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  useColorScheme,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { format } from 'date-fns';
import { usePayableStore } from '../stores/payableStore';
import { useAccountStore } from '../stores/accountStore';
import { useSettingsStore } from '../stores/settingsStore';
import { getTheme } from '../constants/theme';
import { getCurrencySymbol, formatCurrency } from '../utils/export';
import { Payable, PayableType } from '../data/models';

export const PayablesScreen: React.FC = () => {
  const { payables, addPayable, updatePayable, deletePayable, setPayableSettled, loading } = usePayableStore();
  const { accounts } = useAccountStore();
  const { currency, theme: themeMode, useMaterial3 } = useSettingsStore();

  const colorScheme = useColorScheme();
  const resolvedTheme = themeMode === 'system' ? colorScheme : themeMode;
  const theme = getTheme(resolvedTheme === 'dark' ? 'dark' : 'light', useMaterial3);
  const currencySymbol = getCurrencySymbol(currency);

  const [selectedType, setSelectedType] = useState<PayableType>('payable');
  const [isModalVisible, setModalVisible] = useState(false);
  const [isDatePickerVisible, setDatePickerVisible] = useState(false);
  const [editingEntry, setEditingEntry] = useState<Payable | null>(null);

  const [personName, setPersonName] = useState('');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [dueDate, setDueDate] = useState<string | null>(null);
  const [accountId, setAccountId] = useState<number | null>(null);

  const list = useMemo(() => {
    return payables.filter((entry) => entry.type === selectedType);
  }, [payables, selectedType]);

  const outstanding = useMemo(() => {
    const unsettled = list.filter((entry) => !entry.isSettled);
    return unsettled.reduce((sum, entry) => sum + entry.amount, 0);
  }, [list]);

  const openCreateModal = () => {
    setEditingEntry(null);
    setPersonName('');
    setAmount('');
    setNote('');
    setDueDate(null);
    setAccountId(null);
    setModalVisible(true);
  };

  const openEditModal = (entry: Payable) => {
    setEditingEntry(entry);
    setPersonName(entry.personName);
    setAmount(entry.amount.toString());
    setNote(entry.note || '');
    setDueDate(entry.dueDate);
    setAccountId(entry.accountId);
    setModalVisible(true);
  };

  const handleSave = async () => {
    if (!personName.trim()) {
      Alert.alert('Error', 'Person name is required');
      return;
    }

    const parsedAmount = parseFloat(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      Alert.alert('Error', 'Please enter a valid amount');
      return;
    }

    try {
      if (editingEntry) {
        await updatePayable({
          id: editingEntry.id,
          personName: personName.trim(),
          amount: parsedAmount,
          note,
          dueDate,
          accountId,
          type: selectedType,
        });
      } else {
        await addPayable({
          type: selectedType,
          personName: personName.trim(),
          amount: parsedAmount,
          note,
          dueDate,
          accountId,
        });
      }

      setModalVisible(false);
    } catch {
      Alert.alert('Error', 'Failed to save entry');
    }
  };

  const handleDelete = (entry: Payable) => {
    Alert.alert('Delete Entry', 'Are you sure you want to delete this record?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deletePayable(entry.id);
          } catch {
            Alert.alert('Error', 'Failed to delete entry');
          }
        },
      },
    ]);
  };

  const toggleSettled = async (entry: Payable) => {
    try {
      await setPayableSettled(entry.id, !entry.isSettled);
    } catch {
      Alert.alert('Error', 'Failed to update status');
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}> 
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: theme.colors.text }]}>Payables</Text>
        <TouchableOpacity
          style={[styles.addButton, { backgroundColor: theme.colors.primary }, theme.shadows.md]}
          onPress={openCreateModal}
        >
          <Text style={styles.addButtonText}>+ Add</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.segmentRow}>
        <TouchableOpacity
          style={[
            styles.segmentButton,
            { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
            selectedType === 'payable' && { backgroundColor: theme.colors.error, borderColor: theme.colors.error },
          ]}
          onPress={() => setSelectedType('payable')}
        >
          <Text style={[styles.segmentText, { color: selectedType === 'payable' ? '#FFF' : theme.colors.text }]}>Payable</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.segmentButton,
            { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
            selectedType === 'receivable' && { backgroundColor: theme.colors.success, borderColor: theme.colors.success },
          ]}
          onPress={() => setSelectedType('receivable')}
        >
          <Text style={[styles.segmentText, { color: selectedType === 'receivable' ? '#FFF' : theme.colors.text }]}>Receivable</Text>
        </TouchableOpacity>
      </View>

      <View style={[styles.summaryCard, { backgroundColor: theme.colors.surface }, theme.shadows.sm]}>
        <Text style={[styles.summaryLabel, { color: theme.colors.textSecondary }]}>Outstanding</Text>
        <Text
          style={[
            styles.summaryValue,
            { color: selectedType === 'payable' ? theme.colors.error : theme.colors.success },
          ]}
        >
          {formatCurrency(outstanding, currencySymbol)}
        </Text>
      </View>

      <ScrollView style={styles.content}>
        {list.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: theme.colors.surface }, theme.shadows.sm]}>
            <Text style={[styles.emptyTitle, { color: theme.colors.text }]}>No records yet</Text>
            <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>Add your first {selectedType} entry to track money movement.</Text>
          </View>
        ) : (
          list.map((entry) => {
            const linkedAccount = entry.accountId ? accounts.find((account) => account.id === entry.accountId) : null;

            return (
              <View key={entry.id} style={[styles.entryCard, { backgroundColor: theme.colors.surface }, theme.shadows.sm]}>
                <View style={styles.entryHeader}>
                  <View>
                    <Text style={[styles.personText, { color: theme.colors.text }]}>{entry.personName}</Text>
                    <Text style={[styles.amountText, { color: entry.type === 'payable' ? theme.colors.error : theme.colors.success }]}>
                      {formatCurrency(entry.amount, currencySymbol)}
                    </Text>
                  </View>
                  <View style={[styles.badge, { backgroundColor: entry.isSettled ? theme.colors.success : theme.colors.warning }]}>
                    <Text style={styles.badgeText}>{entry.isSettled ? 'Settled' : 'Open'}</Text>
                  </View>
                </View>

                <Text style={[styles.metaText, { color: theme.colors.textSecondary }]}>Due: {entry.dueDate ?? 'No due date'}</Text>
                <Text style={[styles.metaText, { color: theme.colors.textSecondary }]}>Account: {linkedAccount?.name ?? 'Not linked'}</Text>
                <Text style={[styles.noteText, { color: theme.colors.text }]}>{entry.note || 'No note'}</Text>

                <View style={styles.actionsRow}>
                  <TouchableOpacity
                    style={[styles.actionButton, { backgroundColor: theme.colors.primary }]}
                    onPress={() => openEditModal(entry)}
                  >
                    <Text style={styles.actionText}>Edit</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.actionButton, { backgroundColor: entry.isSettled ? theme.colors.warning : theme.colors.success }]}
                    onPress={() => toggleSettled(entry)}
                  >
                    <Text style={styles.actionText}>{entry.isSettled ? 'Reopen' : 'Settle'}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.actionButton, { backgroundColor: theme.colors.error }]}
                    onPress={() => handleDelete(entry)}
                  >
                    <Text style={styles.actionText}>Delete</Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

      <Modal
        visible={isModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={[styles.modalOverlay, { backgroundColor: theme.colors.dialog?.overlay || 'rgba(0,0,0,0.5)' }]}>
          <View style={[styles.modalCard, { backgroundColor: theme.colors.dialog?.background || theme.colors.surfaceElevated }]}> 
            <Text style={[styles.modalTitle, { color: theme.colors.text }]}>{editingEntry ? 'Edit Entry' : `Add ${selectedType === 'payable' ? 'Payable' : 'Receivable'}`}</Text>

            <TextInput
              style={[styles.input, { borderColor: theme.colors.border, color: theme.colors.text, backgroundColor: theme.colors.surface }]}
              value={personName}
              onChangeText={setPersonName}
              placeholder="Person name"
              placeholderTextColor={theme.colors.textSecondary}
            />
            <TextInput
              style={[styles.input, { borderColor: theme.colors.border, color: theme.colors.text, backgroundColor: theme.colors.surface }]}
              value={amount}
              onChangeText={setAmount}
              keyboardType="decimal-pad"
              placeholder="Amount"
              placeholderTextColor={theme.colors.textSecondary}
            />

            <TouchableOpacity
              style={[styles.input, styles.dateInput, { borderColor: theme.colors.border, backgroundColor: theme.colors.surface }]}
              onPress={() => setDatePickerVisible(true)}
            >
              <Text style={{ color: dueDate ? theme.colors.text : theme.colors.textSecondary }}>
                {dueDate ?? 'Select due date (optional)'}
              </Text>
            </TouchableOpacity>

            <Text style={[styles.accountLabel, { color: theme.colors.text }]}>Link Account (optional)</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.accountSelectorScroll}>
              <View style={styles.accountSelectorRow}>
                <TouchableOpacity
                  style={[
                    styles.accountChip,
                    { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
                    accountId === null && { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary },
                  ]}
                  onPress={() => setAccountId(null)}
                >
                  <Text style={[styles.accountChipText, { color: accountId === null ? '#FFF' : theme.colors.text }]}>None</Text>
                </TouchableOpacity>
                {accounts.map((account) => (
                  <TouchableOpacity
                    key={account.id}
                    style={[
                      styles.accountChip,
                      { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
                      accountId === account.id && { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary },
                    ]}
                    onPress={() => setAccountId(account.id)}
                  >
                    <Text style={[styles.accountChipText, { color: accountId === account.id ? '#FFF' : theme.colors.text }]}>
                      {account.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>

            <TextInput
              style={[
                styles.input,
                styles.noteInput,
                { borderColor: theme.colors.border, color: theme.colors.text, backgroundColor: theme.colors.surface },
              ]}
              value={note}
              onChangeText={setNote}
              placeholder="Note"
              placeholderTextColor={theme.colors.textSecondary}
              multiline
            />

            <View style={styles.modalActionRow}>
              <TouchableOpacity
                style={[styles.modalButton, { borderColor: theme.colors.border, borderWidth: 1 }]}
                onPress={() => setModalVisible(false)}
              >
                <Text style={[styles.modalButtonText, { color: theme.colors.text }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: theme.colors.primary }, loading && { opacity: 0.7 }]}
                onPress={handleSave}
                disabled={loading}
              >
                <Text style={[styles.modalButtonText, { color: '#FFF' }]}>{loading ? 'Saving...' : 'Save'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {isDatePickerVisible && (
          <DateTimePicker
            value={dueDate ? new Date(dueDate) : new Date()}
            mode="date"
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            onValueChange={(_event, dateValue) => {
              if (dateValue) {
                setDueDate(format(dateValue, 'yyyy-MM-dd'));
              }

              if (Platform.OS === 'android') {
                setDatePickerVisible(false);
              }
            }}
            onDismiss={() => setDatePickerVisible(false)}
          />
        )}
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 52,
    paddingBottom: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: '700',
  },
  addButton: {
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 9,
  },
  addButtonText: {
    color: '#FFF',
    fontWeight: '700',
  },
  segmentRow: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  segmentButton: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    alignItems: 'center',
    paddingVertical: 12,
  },
  segmentText: {
    fontWeight: '700',
    fontSize: 14,
  },
  summaryCard: {
    marginHorizontal: 20,
    marginBottom: 12,
    borderRadius: 12,
    padding: 16,
  },
  summaryLabel: {
    fontSize: 12,
    marginBottom: 4,
  },
  summaryValue: {
    fontSize: 26,
    fontWeight: '700',
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  emptyCard: {
    borderRadius: 12,
    padding: 20,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
  },
  entryCard: {
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
  },
  entryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  personText: {
    fontSize: 16,
    fontWeight: '700',
  },
  amountText: {
    fontSize: 20,
    fontWeight: '700',
    marginTop: 2,
  },
  badge: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  badgeText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '700',
  },
  metaText: {
    fontSize: 12,
    marginBottom: 3,
  },
  noteText: {
    fontSize: 14,
    marginTop: 6,
    marginBottom: 10,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    flex: 1,
    borderRadius: 8,
    alignItems: 'center',
    paddingVertical: 8,
  },
  actionText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    padding: 16,
  },
  modalCard: {
    borderRadius: 16,
    padding: 16,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 12,
  },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
    marginBottom: 10,
  },
  dateInput: {
    justifyContent: 'center',
  },
  accountLabel: {
    fontWeight: '600',
    marginTop: 4,
    marginBottom: 8,
  },
  accountSelectorScroll: {
    marginBottom: 10,
  },
  accountSelectorRow: {
    flexDirection: 'row',
    gap: 8,
  },
  accountChip: {
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  accountChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  noteInput: {
    minHeight: 82,
    textAlignVertical: 'top',
  },
  modalActionRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  modalButton: {
    flex: 1,
    borderRadius: 10,
    alignItems: 'center',
    paddingVertical: 12,
  },
  modalButtonText: {
    fontSize: 14,
    fontWeight: '700',
  },
});
