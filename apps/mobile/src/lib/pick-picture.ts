import * as ImageManipulator from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

const SIZE = 512;

/**
 * Lets the person choose and crop a square picture, then shrinks it so it is small and quick to upload.
 * Resolves with a Blob ready to send, or null when they back out.
 */
export async function pickPicture(): Promise<Blob | null> {
  const picked = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 1,
  });
  const asset = picked.assets?.[0];
  if (picked.canceled || !asset) return null;

  const context = ImageManipulator.manipulate(asset.uri);
  context.resize({ width: SIZE, height: SIZE });
  const rendered = await context.renderAsync();
  const result = await rendered.saveAsync({ format: ImageManipulator.SaveFormat.JPEG, compress: 0.8 });
  return (await fetch(result.uri)).blob();
}
