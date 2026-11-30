// Nishan Document Picker Provider
// Prompts the native OS document picker for universal document types (PDF, JPG, PNG, TXT, DOCX)

import * as DocumentPicker from 'expo-document-picker';
import { Alert } from 'react-native';

export interface PickedDocument {
  uri: string;
  name: string;
  mimeType: string;
  size?: number;
}

export class DocumentPickerProvider {
  /**
   * Prompts native document picker supporting arbitrary document files.
   * File formats: PDF, JPG, JPEG, PNG, TXT, DOCX.
   */
  public static async pickDocument(): Promise<PickedDocument | null> {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: [
          'application/pdf',
          'image/*',
          'text/plain',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          'application/msword',
        ],
        copyToCacheDirectory: true,
        multiple: false,
      });

      if (result.canceled || !result.assets || result.assets.length === 0) {
        return null;
      }

      const asset = result.assets[0];

      // 25MB maximum size limit
      if (asset.size && asset.size > 25 * 1024 * 1024) {
        Alert.alert('File Too Large', 'Please select a document smaller than 25MB.');
        return null;
      }

      let mimeType = asset.mimeType || 'application/octet-stream';
      const name = asset.name || 'document';
      const ext = name.split('.').pop()?.toLowerCase();

      if (ext === 'pdf') mimeType = 'application/pdf';
      else if (ext === 'txt') mimeType = 'text/plain';
      else if (ext === 'jpg' || ext === 'jpeg') mimeType = 'image/jpeg';
      else if (ext === 'png') mimeType = 'image/png';
      else if (ext === 'docx') {
        mimeType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
      }

      return {
        uri: asset.uri,
        name,
        mimeType,
        size: asset.size,
      };
    } catch (err: any) {
      console.warn('[DocumentPicker] Error picking document:', err?.message || err);
      return null;
    }
  }
}
