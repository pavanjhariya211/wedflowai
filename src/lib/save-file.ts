import { Share } from 'react-native';

// Phones: hand the file's text to the share sheet so it can be saved to Files, Drive or email.
export async function saveTextFile(name: string, text: string) {
 await Share.share({ title: name, message: text });
}
