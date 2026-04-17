import Share from 'react-native-share';
import { Platform } from 'react-native';

const getFileUrl = (filePath) => {
  if (Platform.OS === 'android' && !filePath.startsWith('file://')) {
    return `file://${filePath}`;
  }
  return filePath;
};

export const shareViaWhatsApp = async (filePath, invoiceNumber) => {
  const fileUrl = getFileUrl(filePath);

  try {
    await Share.open({
      title: `Invoice ${invoiceNumber}`,
      message: `Please find Invoice ${invoiceNumber} from OM SHREE TEXTILES attached.`,
      url: fileUrl,
      type: 'application/pdf',
      social: Share.Social.WHATSAPP,
      // No specific whatsapp number - let the user choose the contact
    });
  } catch (error) {
    // User cancelled or WhatsApp not installed
    if (error.message && error.message.includes('User did not share')) {
      return; // User cancelled - do nothing
    }
    // If WhatsApp-specific sharing fails, fall back to generic share
    if (
      error.message &&
      (error.message.includes('not installed') || error.message.includes('ACTIVITY_NOT_FOUND'))
    ) {
      await Share.open({
        title: `Invoice ${invoiceNumber}`,
        message: `Please find Invoice ${invoiceNumber} from OM SHREE TEXTILES attached.`,
        url: fileUrl,
        type: 'application/pdf',
      });
    } else {
      throw error;
    }
  }
};

export const shareViaEmail = async (filePath, invoiceNumber, accountantEmail = '') => {
  const fileUrl = getFileUrl(filePath);

  try {
    await Share.open({
      title: `Invoice ${invoiceNumber}`,
      subject: `Invoice ${invoiceNumber} - OM SHREE TEXTILES`,
      message: `Dear Sir/Madam,\n\nPlease find Invoice ${invoiceNumber} from OM SHREE TEXTILES attached.\n\nThank you for your business.\n\nRegards,\nOM SHREE TEXTILES`,
      url: fileUrl,
      type: 'application/pdf',
      email: accountantEmail,
    });
  } catch (error) {
    if (error.message && error.message.includes('User did not share')) {
      return; // User cancelled - do nothing
    }
    throw error;
  }
};
