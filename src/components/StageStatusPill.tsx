// Nishan Top Stage Status Pill
// Non-blocking progress indicator & confirmation pill with Edit / Cancel actions

import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Colors, Typography, Spacing, BorderRadius } from '../theme/tokens';
import { PipelineState } from '../store/appStore';
import { ParsedCommand } from '../engine/parser';

interface StageStatusPillProps {
  pipelineState: PipelineState;
  stageMessage?: string;
  command?: ParsedCommand | null;
  drawCount?: number;
  onEdit?: () => void;
  onCancel?: () => void;
  isSlowNetwork?: boolean;
}

export const StageStatusPill: React.FC<StageStatusPillProps> = ({
  pipelineState,
  stageMessage,
  command,
  drawCount = 0,
  onEdit,
  onCancel,
  isSlowNetwork = false,
}) => {
  if (pipelineState === 'idle' && !command) {
    return null;
  }

  let displayText = stageMessage || 'Working...';
  let showEdit = false;

  if (pipelineState === 'listening') {
    displayText = 'Listening...';
  } else if (pipelineState === 'reading_ocr') {
    displayText = 'Reading document...';
  } else if (pipelineState === 'checking_rows') {
    displayText = 'Checking rows...';
  } else if (pipelineState === 'results' && command) {
    showEdit = true;
    switch (command.intent) {
      case 'range_check':
        displayText = `Showing: values outside printed range (${drawCount})`;
        break;
      case 'amount_filter':
        displayText = `Showing: charges above ${command.params?.threshold ?? 'limit'} (${drawCount})`;
        break;
      case 'repeated_entry_group':
        displayText = `Showing: duplicate charges (${drawCount})`;
        break;
      case 'find_extremum':
        displayText = `${command.params?.extremumDirection === 'min' ? 'Lowest' : 'Highest'} ${command.params?.targetField || 'value'} (${drawCount})`;
        break;
      case 'calculate_aggregate':
        displayText = `Calculated ${command.params?.aggregateOp || 'average'} (${drawCount})`;
        break;
      case 'find_receipt_field':
        displayText = `Receipt: ${command.params?.receiptField || 'item'} (${drawCount})`;
        break;
      case 'filter_by_field':
        displayText = `${command.params?.targetField || 'Filter'} = ${command.params?.targetValue || ''} (${drawCount})`;
        break;
      case 'find_total_amount':
        displayText = `Total amount (${drawCount})`;
        break;
      case 'semantic_search':
        displayText = `Showing: "${command.params?.searchTerm ?? 'term'}" (${drawCount})`;
        break;
      default:
        displayText = `Showing: ${drawCount} findings`;
    }
  } else if (pipelineState === 'ask') {
    displayText = 'Which one did you mean?';
  } else if (pipelineState === 'refuse') {
    displayText =
      command?.intent === 'medical_advice_refuse'
        ? 'Cannot recommend medicines or treatment'
        : 'Unable to verify printed range';
  }

  return (
    <View style={styles.container} pointerEvents="box-none">
      <View style={styles.pill}>
        <Text style={styles.text} numberOfLines={1}>
          {displayText}
        </Text>

        {showEdit && onEdit && (
          <TouchableOpacity
            style={styles.actionButton}
            onPress={onEdit}
            accessibilityRole="button"
            accessibilityLabel="Edit instruction"
          >
            <Text style={styles.actionText}>Edit</Text>
          </TouchableOpacity>
        )}

        {isSlowNetwork && onCancel && (
          <TouchableOpacity
            style={[styles.actionButton, styles.cancelButton]}
            onPress={onCancel}
            accessibilityRole="button"
            accessibilityLabel="Cancel operation"
          >
            <Text style={[styles.actionText, styles.cancelText]}>Cancel</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 12,
    left: Spacing.lg,
    right: Spacing.lg,
    alignItems: 'center',
    zIndex: 100,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.confirmationBar,
    borderColor: Colors.structuralBorder,
    borderWidth: 1,
    borderRadius: BorderRadius.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    maxWidth: '96%',
    minHeight: 40,
  },
  text: {
    fontFamily: Typography.fontPrimary,
    fontSize: Typography.sizeMD,
    color: Colors.primaryInk,
    fontWeight: '500',
    flexShrink: 1,
    marginRight: Spacing.sm,
  },
  actionButton: {
    minWidth: 48,
    minHeight: 36,
    paddingHorizontal: Spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.cardSurface,
    borderColor: Colors.structuralBorder,
    borderWidth: 1,
    borderRadius: BorderRadius.sm,
    marginLeft: Spacing.xs,
  },
  actionText: {
    fontFamily: Typography.fontPrimary,
    fontSize: Typography.sizeSM,
    fontWeight: '600',
    color: Colors.primaryInk,
  },
  cancelButton: {
    borderColor: Colors.refusalRed,
    backgroundColor: Colors.refusalRedLight,
  },
  cancelText: {
    color: Colors.refusalRed,
  },
});
