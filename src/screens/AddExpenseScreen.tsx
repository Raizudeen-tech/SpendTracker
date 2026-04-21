import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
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
import { format } from 'date-fns';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useExpenseStore } from '../stores/expenseStore';
import { useCategoryStore } from '../stores/categoryStore';
import { useAccountStore } from '../stores/accountStore';
import { useSettingsStore } from '../stores/settingsStore';
import { getTheme } from '../constants/theme';
import { getCurrencySymbol } from '../utils/export';
import { Category } from '../data/models';

export const AddExpenseScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { addExpense } = useExpenseStore();
  const { categories, addCategory, updateCategory, deleteCategory, getCategoryExpenseCount } = useCategoryStore();
  const { accounts, addAccount, loading: accountsLoading } = useAccountStore();
  const { currency, theme: themeMode, useMaterial3 } = useSettingsStore();
  const systemScheme = useColorScheme() || 'light';
  const resolvedMode = themeMode === 'system' ? systemScheme : themeMode;
  const theme = getTheme(resolvedMode === 'dark' ? 'dark' : 'light', useMaterial3);
  const currencySymbol = getCurrencySymbol(currency);

  const [amount, setAmount] = useState('');
  const [selectedType, setSelectedType] = useState<'expense' | 'income'>('expense');
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [selectedAccount, setSelectedAccount] = useState<number | null>(accounts.length > 0 ? accounts[0].id : null);
  const [note, setNote] = useState('');
  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [loading, setLoading] = useState(false);
  const [isDatePickerVisible, setDatePickerVisibility] = useState(false);

  const [isCategoryModalVisible, setIsCategoryModalVisible] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [categoryName, setCategoryName] = useState('');
  const [categoryColor, setCategoryColor] = useState(theme.colors.categoryColors[0]);

  const categoriesForType = useMemo(() => {
    return categories.filter((category) => category.type === selectedType);
  }, [categories, selectedType]);

  useEffect(() => {
    if (!selectedAccount && accounts.length > 0) {
      setSelectedAccount(accounts[0].id);
    }
  }, [accounts, selectedAccount]);

  useEffect(() => {
    const hasSelectedCategory = categoriesForType.some((category) => category.id === selectedCategory);
    if (!hasSelectedCategory) {
      setSelectedCategory(categoriesForType.length > 0 ? categoriesForType[0].id : null);
    }
  }, [categoriesForType, selectedCategory]);

  const handleCreateDefaultAccount = async () => {
    try {
      await addAccount({ name: 'Main Account', balance: 0, currency });
      Alert.alert('Account created', 'A default account has been added.');
    } catch {
      Alert.alert('Error', 'Failed to create account. Please try again.');
    }
  };

  const handleOpenCategoryModal = () => {
    setEditingCategory(null);
    setCategoryName('');
    setCategoryColor(theme.colors.categoryColors[0]);
    setIsCategoryModalVisible(true);
  };

  const handleEditCategory = (category: Category) => {
    setEditingCategory(category);
    setCategoryName(category.name);
    setCategoryColor(category.color);
    setIsCategoryModalVisible(true);
  };

  const handleSaveCategory = async () => {
    const trimmed = categoryName.trim();
    if (!trimmed) {
      Alert.alert('Error', 'Category name is required');
      return;
    }

    try {
      if (editingCategory) {
        await updateCategory({
          id: editingCategory.id,
          name: trimmed,
          color: categoryColor,
          type: selectedType,
          icon: editingCategory.icon,
        });
      } else {
        await addCategory({
          name: trimmed,
          color: categoryColor,
          type: selectedType,
          icon: selectedType === 'income' ? 'cash' : 'receipt',
        });
      }

      setIsCategoryModalVisible(false);
      setEditingCategory(null);
      setCategoryName('');
      setCategoryColor(theme.colors.categoryColors[0]);
    } catch {
      Alert.alert('Error', 'Failed to save category');
    }
  };

  const handleDeleteCategory = async (category: Category) => {
    try {
      const expenseCount = await getCategoryExpenseCount(category.id);
      const warning =
        expenseCount > 0
          ? `Deleting this category will also remove ${expenseCount} transaction(s). Continue?`
          : 'Delete this category?';

      Alert.alert('Delete category', warning, [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteCategory(category.id);
            } catch {
              Alert.alert('Error', 'Failed to delete category');
            }
          },
        },
      ]);
    } catch {
      Alert.alert('Error', 'Failed to delete category');
    }
  };

  const showDatePicker = () => setDatePickerVisibility(true);
  const hideDatePicker = () => setDatePickerVisibility(false);
  const handleDateValueChange = (_event: unknown, selectedDate?: Date) => {
    if (!selectedDate) {
      return;
    }

    setDate(format(selectedDate, 'yyyy-MM-dd'));

    if (Platform.OS === 'android') {
      hideDatePicker();
    }
  };

  const handleSave = async () => {
    if (!amount || parseFloat(amount) <= 0) {
      Alert.alert('Error', 'Please enter a valid amount');
      return;
    }
    if (!selectedCategory) {
      Alert.alert('Error', `Please select a ${selectedType} category`);
      return;
    }
    if (!selectedAccount) {
      Alert.alert('Error', 'Please select an account');
      return;
    }

    setLoading(true);
    try {
      await addExpense({
        amount: parseFloat(amount),
        categoryId: selectedCategory,
        accountId: selectedAccount,
        note,
        date,
        type: selectedType,
      });

      Alert.alert('Success', `${selectedType === 'income' ? 'Income' : 'Expense'} added successfully`);
      setAmount('');
      setNote('');
      setDate(format(new Date(), 'yyyy-MM-dd'));

      navigation.navigate('Home');
    } catch {
      Alert.alert('Error', 'Failed to add transaction');
    } finally {
      setLoading(false);
    }
  };

  const scrollRef = useRef<ScrollView>(null);
  const [noteOffsetY, setNoteOffsetY] = useState(0);

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={0}
    >
      <ScrollView
        ref={scrollRef}
        style={[styles.container, { backgroundColor: theme.colors.background }]}
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="automatic"
      >
        <View style={styles.header}>
          <Text style={[styles.headerTitle, { color: theme.colors.text }]}>Add Transaction</Text>
        </View>

        <View style={styles.section}>
          <Text style={[styles.label, { color: theme.colors.text }]}>Type</Text>
          <View style={styles.typeContainer}>
            <TouchableOpacity
              style={[
                styles.typeButton,
                { backgroundColor: theme.colors.surface },
                selectedType === 'expense' && { backgroundColor: theme.colors.expense },
                theme.shadows.sm,
              ]}
              onPress={() => setSelectedType('expense')}
            >
              <Text
                style={[
                  styles.typeText,
                  { color: theme.colors.text },
                  selectedType === 'expense' && { color: '#FFF' },
                ]}
              >
                Expense
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.typeButton,
                { backgroundColor: theme.colors.surface },
                selectedType === 'income' && { backgroundColor: theme.colors.income },
                theme.shadows.sm,
              ]}
              onPress={() => setSelectedType('income')}
            >
              <Text
                style={[
                  styles.typeText,
                  { color: theme.colors.text },
                  selectedType === 'income' && { color: '#FFF' },
                ]}
              >
                Income
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={[styles.label, { color: theme.colors.text }]}>Amount</Text>
          <View style={[styles.amountContainer, { backgroundColor: theme.colors.surface }, theme.shadows.sm]}>
            <Text style={[styles.currencySymbol, { color: theme.colors.primary }]}>{currencySymbol}</Text>
            <TextInput
              style={[styles.amountInput, { color: theme.colors.text }]}
              value={amount}
              onChangeText={setAmount}
              keyboardType="decimal-pad"
              placeholder="0.00"
              placeholderTextColor={theme.colors.textSecondary}
            />
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.categoryHeaderRow}>
            <Text style={[styles.label, { color: theme.colors.text }]}>
              {selectedType === 'income' ? 'Income Category' : 'Expense Category'}
            </Text>
            <TouchableOpacity
              style={[styles.manageCategoryButton, { borderColor: theme.colors.border }]}
              onPress={handleOpenCategoryModal}
            >
              <Text style={[styles.manageCategoryButtonText, { color: theme.colors.text }]}>Manage</Text>
            </TouchableOpacity>
          </View>

          {categoriesForType.length === 0 ? (
            <View style={[styles.emptyCard, { backgroundColor: theme.colors.surface }, theme.shadows.sm]}>
              <Text style={[styles.emptyTitle, { color: theme.colors.text }]}>No categories found</Text>
              <Text style={[styles.emptyDesc, { color: theme.colors.textSecondary }]}>Create your first category for this transaction type.</Text>
              <TouchableOpacity
                style={[styles.primaryButton, { backgroundColor: theme.colors.primary }, theme.shadows.sm]}
                onPress={handleOpenCategoryModal}
              >
                <Text style={styles.primaryButtonText}>Add category</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.categoryContainer}>
                {categoriesForType.map((category) => (
                  <TouchableOpacity
                    key={category.id}
                    style={[
                      styles.categoryChip,
                      {
                        backgroundColor: selectedCategory === category.id ? category.color : theme.colors.surface,
                        borderColor: category.color,
                        borderWidth: 1,
                      },
                      theme.shadows.sm,
                    ]}
                    onPress={() => setSelectedCategory(category.id)}
                  >
                    <Text
                      style={[
                        styles.categoryChipText,
                        { color: selectedCategory === category.id ? '#FFF' : category.color },
                      ]}
                    >
                      {category.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
          )}
        </View>

        <View style={styles.section}>
          <Text style={[styles.label, { color: theme.colors.text }]}>Account</Text>
          {accounts.length === 0 ? (
            <View style={[styles.emptyCard, { backgroundColor: theme.colors.surface }, theme.shadows.sm]}>
              <Text style={[styles.emptyTitle, { color: theme.colors.text }]}>No accounts found</Text>
              <Text style={[styles.emptyDesc, { color: theme.colors.textSecondary }]}>You need an account to record a transaction.</Text>
              <TouchableOpacity
                style={[styles.primaryButton, { backgroundColor: theme.colors.primary }, theme.shadows.sm]}
                onPress={handleCreateDefaultAccount}
                disabled={accountsLoading}
              >
                <Text style={styles.primaryButtonText}>{accountsLoading ? 'Creating...' : 'Create default account'}</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.accountContainer}>
              {accounts.map((account) => (
                <TouchableOpacity
                  key={account.id}
                  style={[
                    styles.accountChip,
                    { backgroundColor: theme.colors.surface },
                    selectedAccount === account.id && { backgroundColor: theme.colors.primary },
                    theme.shadows.sm,
                  ]}
                  onPress={() => setSelectedAccount(account.id)}
                >
                  <Text
                    style={[
                      styles.accountChipText,
                      { color: theme.colors.text },
                      selectedAccount === account.id && { color: '#FFF' },
                    ]}
                  >
                    {account.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

        <View style={styles.section} onLayout={(event) => setNoteOffsetY(event.nativeEvent.layout.y)}>
          <Text style={[styles.label, { color: theme.colors.text }]}>Note (Optional)</Text>
          <TextInput
            style={[
              styles.noteInput,
              { backgroundColor: theme.colors.surface, color: theme.colors.text },
              theme.shadows.sm,
            ]}
            value={note}
            onChangeText={setNote}
            onFocus={() => {
              requestAnimationFrame(() => {
                scrollRef.current?.scrollTo({ y: Math.max(noteOffsetY - 12, 0), animated: true });
              });
            }}
            placeholder="Add a note..."
            placeholderTextColor={theme.colors.textSecondary}
            multiline
            numberOfLines={4}
            scrollEnabled
          />
        </View>

        <View style={styles.section}>
          <Text style={[styles.label, { color: theme.colors.text }]}>Date</Text>
          <TouchableOpacity
            style={[styles.dateInput, { backgroundColor: theme.colors.surface }, theme.shadows.sm]}
            onPress={showDatePicker}
          >
            <Text style={{ color: theme.colors.text }}>{date}</Text>
          </TouchableOpacity>
          {isDatePickerVisible && (
            <DateTimePicker
              value={new Date(date)}
              mode="date"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              onValueChange={handleDateValueChange}
              onDismiss={hideDatePicker}
            />
          )}
        </View>

        <TouchableOpacity
          style={[
            styles.saveButton,
            { backgroundColor: theme.colors.primary },
            theme.shadows.lg,
            (loading || accounts.length === 0 || !selectedAccount) && { opacity: 0.5 },
          ]}
          onPress={handleSave}
          disabled={loading || accounts.length === 0 || !selectedAccount}
        >
          <Text style={styles.saveButtonText}>{loading ? 'Saving...' : 'Save Transaction'}</Text>
        </TouchableOpacity>
      </ScrollView>

      <Modal
        visible={isCategoryModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setIsCategoryModalVisible(false)}
      >
        <View style={[styles.modalOverlay, { backgroundColor: theme.colors.dialog?.overlay || 'rgba(0, 0, 0, 0.5)' }]}>
          <View style={[styles.modalCard, { backgroundColor: theme.colors.dialog?.background || theme.colors.surfaceElevated }]}> 
            <Text style={[styles.modalTitle, { color: theme.colors.text }]}>Manage {selectedType === 'income' ? 'Income' : 'Expense'} Categories</Text>

            <TextInput
              style={[
                styles.modalInput,
                { color: theme.colors.text, borderColor: theme.colors.border, backgroundColor: theme.colors.surface },
              ]}
              value={categoryName}
              onChangeText={setCategoryName}
              placeholder="Category name"
              placeholderTextColor={theme.colors.textSecondary}
            />

            <View style={styles.colorRow}>
              {theme.colors.categoryColors.map((color) => (
                <TouchableOpacity
                  key={color}
                  style={[
                    styles.colorDot,
                    { backgroundColor: color },
                    categoryColor === color && { borderColor: theme.colors.text, borderWidth: 2 },
                  ]}
                  onPress={() => setCategoryColor(color)}
                />
              ))}
            </View>

            <View style={styles.modalActionRow}>
              <TouchableOpacity
                style={[styles.modalButton, { borderColor: theme.colors.border, borderWidth: 1 }]}
                onPress={() => {
                  setEditingCategory(null);
                  setCategoryName('');
                  setCategoryColor(theme.colors.categoryColors[0]);
                }}
              >
                <Text style={[styles.modalButtonText, { color: theme.colors.text }]}>Clear</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: theme.colors.primary }]}
                onPress={handleSaveCategory}
              >
                <Text style={[styles.modalButtonText, { color: '#FFF' }]}>{editingCategory ? 'Update' : 'Save'}</Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalList}>
              {categoriesForType.map((category) => (
                <View key={category.id} style={[styles.modalListItem, { borderColor: theme.colors.border }]}>
                  <View style={styles.modalListLeft}>
                    <View style={[styles.modalSwatch, { backgroundColor: category.color }]} />
                    <Text style={[styles.modalListText, { color: theme.colors.text }]}>{category.name}</Text>
                  </View>
                  <View style={styles.modalListActions}>
                    <TouchableOpacity
                      style={[styles.smallAction, { backgroundColor: theme.colors.primary }]}
                      onPress={() => handleEditCategory(category)}
                    >
                      <Text style={styles.smallActionText}>Edit</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.smallAction, { backgroundColor: theme.colors.error }]}
                      onPress={() => handleDeleteCategory(category)}
                    >
                      <Text style={styles.smallActionText}>Delete</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </ScrollView>

            <TouchableOpacity
              style={[styles.closeModalButton, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
              onPress={() => setIsCategoryModalVisible(false)}
            >
              <Text style={[styles.closeModalButtonText, { color: theme.colors.text }]}>Done</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    padding: 20,
    paddingTop: 52,
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: '700',
  },
  section: {
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  typeContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  typeButton: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  typeText: {
    fontSize: 16,
    fontWeight: '600',
  },
  amountContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
  },
  currencySymbol: {
    fontSize: 32,
    fontWeight: '700',
    marginRight: 8,
  },
  amountInput: {
    flex: 1,
    fontSize: 32,
    fontWeight: '700',
  },
  categoryHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  manageCategoryButton: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 12,
  },
  manageCategoryButtonText: {
    fontSize: 13,
    fontWeight: '600',
  },
  categoryContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  categoryChip: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 20,
    marginBottom: 4,
  },
  categoryChipText: {
    fontSize: 14,
    fontWeight: '600',
  },
  accountContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  accountChip: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 20,
  },
  accountChipText: {
    fontSize: 14,
    fontWeight: '600',
  },
  noteInput: {
    padding: 16,
    borderRadius: 12,
    fontSize: 16,
    textAlignVertical: 'top',
    minHeight: 80,
    maxHeight: 160,
  },
  dateInput: {
    padding: 16,
    borderRadius: 12,
    fontSize: 16,
  },
  saveButton: {
    margin: 20,
    padding: 18,
    borderRadius: 12,
    alignItems: 'center',
  },
  saveButtonText: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: '700',
  },
  emptyCard: {
    padding: 16,
    borderRadius: 12,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  emptyDesc: {
    fontSize: 14,
    marginBottom: 12,
  },
  primaryButton: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    alignSelf: 'flex-start',
  },
  primaryButtonText: {
    color: '#FFF',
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
    maxHeight: '85%',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 12,
  },
  modalInput: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
  },
  colorRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 12,
  },
  colorDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
  },
  modalActionRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  modalButton: {
    flex: 1,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  modalButtonText: {
    fontWeight: '700',
  },
  modalList: {
    marginBottom: 12,
  },
  modalListItem: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    marginBottom: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalListLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  modalSwatch: {
    width: 16,
    height: 16,
    borderRadius: 8,
    marginRight: 8,
  },
  modalListText: {
    fontWeight: '600',
    flexShrink: 1,
  },
  modalListActions: {
    flexDirection: 'row',
    gap: 8,
    marginLeft: 8,
  },
  smallAction: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  smallActionText: {
    color: '#FFF',
    fontWeight: '700',
    fontSize: 12,
  },
  closeModalButton: {
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  closeModalButtonText: {
    fontWeight: '700',
  },
});
