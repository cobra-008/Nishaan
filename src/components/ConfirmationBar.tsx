// ConfirmationBar
// Shows the interpreted command before execution.
// Editable top bar with outlined Edit and solid Run buttons.

import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  Keyboard,
} from 'react-native';
import { Colors, Typography, Spacing, BorderRadius, Sizing } from '../theme/tokens';
import { ParsedCommand, formatConfirmationText } from '../engine/parser';

interface Props {
  command: ParsedCommand;
  lang?: string;
  onEdit: (newText: string) => void;
  onRun: () => void;
  onCancel: () => void;
}

export const ConfirmationBar: React.FC<Props> = ({
  command,
  lang = 'en-IN',
  onEdit,
  onRun,
  onCancel,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(formatConfirmationText(command, lang));

  const handleEditPress = () => {
    setIsEditing(true);
  };

  const handleEditDone = () => {
    setIsEditing(false);
    Keyboard.dismiss();
    if (editText.trim()) {
      onEdit(editText.trim());
    }
  };

  const handleRunPress = () => {
    if (isEditing) {
      handleEditDone();
    }
    onRun();
  };

  return (
    <View style={styles.container}>
      {/* Label */}
      <Text style={styles.checkingLabel}>
        {lang === 'hi-IN' ? 'Check ho raha hai:' : lang === 'ta-IN' ? 'Paarkkirein:' : 'Checking:'}
      </Text>

      {/* Command Display / Edit */}
      {isEditing ? (
        <TextInput
          style={styles.editInput}
          value={editText}
          onChangeText={setEditText}
          onSubmitEditing={handleEditDone}
          autoFocus
          returnKeyType="done"
          accessibilityLabel="Edit your command"
          multiline={false}
        />
      ) : (
        <Text style={styles.commandText} numberOfLines={2}>
          {formatConfirmationText(command, lang)}
        </Text>
      )}

      {/* Action Buttons */}
      <View style={styles.actions}>
        <TouchableOpacity
          style={styles.cancelBtn}
          onPress={onCancel}
          accessibilityRole="button"
          accessibilityLabel="Cancel"
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Text style={styles.cancelText}>
            {lang === 'hi-IN' ? 'Ruko' : lang === 'ta-IN' ? 'Nillunga' : 'Cancel'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.editBtn}
          onPress={isEditing ? handleEditDone : handleEditPress}
          accessibilityRole="button"
          accessibilityLabel={isEditing ? 'Done editing' : 'Edit command'}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Text style={styles.editBtnText}>
            {isEditing
              ? (lang === 'hi-IN' ? 'Ho Gaya' : lang === 'ta-IN' ? 'Mudindhadhu' : 'Done')
              : (lang === 'hi-IN' ? 'Edit' : lang === 'ta-IN' ? 'Thiruththu' : 'Edit')
            }
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.runBtn}
          onPress={handleRunPress}
          accessibilityRole="button"
          accessibilityLabel="Run command"
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Text style={styles.runBtnText}>
            {lang === 'hi-IN' ? 'Chalao' : lang === 'ta-IN' ? 'Odi' : 'Run'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.confirmationBar,
    borderWidth: Sizing.borderThin,
    borderColor: Colors.structuralBorder,
    borderRadius: BorderRadius.sm,
    padding: Spacing.lg,
    gap: Spacing.sm,
  },
  checkingLabel: {
    fontSize: Typography.sizeSM,
    fontWeight: Typography.weightSemibold,
    color: Colors.secondaryText,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  commandText: {
    fontSize: Typography.sizeMD,
    fontWeight: Typography.weightMedium,
    color: Colors.primaryInk,
    lineHeight: Typography.sizeMD * Typography.lineHeightNormal,
  },
  editInput: {
    fontSize: Typography.sizeMD,
    color: Colors.primaryInk,
    borderBottomWidth: Sizing.borderThin,
    borderBottomColor: Colors.amber,
    paddingBottom: Spacing.xs,
    minHeight: Sizing.touchTarget,
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: Spacing.xs,
    justifyContent: 'flex-end',
  },
  cancelBtn: {
    minHeight: Sizing.touchTarget,
    paddingHorizontal: Spacing.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelText: {
    fontSize: Typography.sizeSM,
    color: Colors.secondaryText,
    fontWeight: Typography.weightMedium,
  },
  editBtn: {
    minHeight: Sizing.touchTarget,
    paddingHorizontal: Spacing.lg,
    borderWidth: Sizing.borderThin,
    borderColor: Colors.primaryInk,
    borderRadius: BorderRadius.sm,
    justifyContent: 'center',
    alignItems: 'center',
  },
  editBtnText: {
    fontSize: Typography.sizeSM,
    color: Colors.primaryInk,
    fontWeight: Typography.weightMedium,
  },
  runBtn: {
    minHeight: Sizing.touchTarget,
    paddingHorizontal: Spacing.xl,
    backgroundColor: Colors.primaryInk,
    borderRadius: BorderRadius.sm,
    justifyContent: 'center',
    alignItems: 'center',
  },
  runBtnText: {
    fontSize: Typography.sizeSM,
    color: Colors.cardSurface,
    fontWeight: Typography.weightSemibold,
    letterSpacing: 0.5,
  },
});
