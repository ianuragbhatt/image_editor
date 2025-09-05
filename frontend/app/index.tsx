import React, { useState } from 'react';
import { 
  Text, 
  View, 
  StyleSheet, 
  TouchableOpacity, 
  Image, 
  Alert, 
  ScrollView,
  ActivityIndicator,
  SafeAreaView,
  StatusBar,
  Platform
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as MediaLibrary from 'expo-media-library';
import { Ionicons } from '@expo/vector-icons';

const EXPO_PUBLIC_BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

const editingOptions = [
  { id: 1, title: 'Make Brighter', instruction: 'Make this image brighter and more vibrant', icon: 'sunny' },
  { id: 2, title: 'Change Background', instruction: 'Change the background to a beautiful landscape', icon: 'image' },
  { id: 3, title: 'Remove Background', instruction: 'Remove the background and make it transparent', icon: 'cut' },
  { id: 4, title: 'Add Blur Effect', instruction: 'Add a nice blur effect to the background while keeping the main subject in focus', icon: 'radio-button-off' },
  { id: 5, title: 'Make it Artistic', instruction: 'Transform this image into an artistic painting style', icon: 'brush' },
  { id: 6, title: 'Add Colors', instruction: 'Enhance the colors and make them more vivid and appealing', icon: 'color-palette' },
];

export default function Index() {
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [editedImage, setEditedImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [currentInstruction, setCurrentInstruction] = useState<string>('');

  const pickImage = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission needed', 'Please grant permission to access your photo library');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
        base64: true,
      });

      if (!result.canceled && result.assets[0].base64) {
        setSelectedImage(result.assets[0].base64);
        setEditedImage(null); // Clear previous edit
        setCurrentInstruction('');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to pick image');
      console.error('Image picker error:', error);
    }
  };

  const editImage = async (instruction: string, title: string) => {
    if (!selectedImage) {
      Alert.alert('No Image', 'Please select an image first');
      return;
    }

    setLoading(true);
    setCurrentInstruction(title);

    try {
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/edit-image`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          image_base64: selectedImage,
          instruction: instruction,
        }),
      });

      const data = await response.json();

      if (data.success) {
        setEditedImage(data.edited_image_base64);
      } else {
        Alert.alert('Error', data.message || 'Failed to edit image');
      }
    } catch (error) {
      Alert.alert('Error', 'Network error. Please try again.');
      console.error('Edit image error:', error);
    } finally {
      setLoading(false);
      setCurrentInstruction('');
    }
  };

  const saveImage = async () => {
    if (!editedImage) {
      Alert.alert('No Image', 'No edited image to save');
      return;
    }

    try {
      const { status } = await MediaLibrary.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission needed', 'Please grant permission to save images');
        return;
      }

      // Convert base64 to file and save
      const filename = `edited_image_${Date.now()}.jpg`;
      const base64Code = editedImage.split("data:image/jpeg;base64,").pop() || editedImage;
      
      // For now, we'll use the MediaLibrary to save
      const asset = await MediaLibrary.createAssetAsync(`data:image/jpeg;base64,${base64Code}`);
      
      if (asset) {
        Alert.alert('Success', 'Image saved to your gallery!');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to save image');
      console.error('Save image error:', error);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#1a1a1a" />
      
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.title}>AI Image Editor</Text>
          <Text style={styles.subtitle}>Select an image and choose an editing style</Text>
        </View>

        {/* Image Selection */}
        <TouchableOpacity style={styles.imagePickerButton} onPress={pickImage}>
          <Ionicons name="camera" size={24} color="#007AFF" />
          <Text style={styles.imagePickerText}>
            {selectedImage ? 'Change Image' : 'Select Image'}
          </Text>
        </TouchableOpacity>

        {/* Original Image */}
        {selectedImage && (
          <View style={styles.imageContainer}>
            <Text style={styles.imageLabel}>Original Image</Text>
            <Image 
              source={{ uri: `data:image/jpeg;base64,${selectedImage}` }} 
              style={styles.image} 
              resizeMode="contain"
            />
          </View>
        )}

        {/* Editing Options */}
        {selectedImage && (
          <View style={styles.editingSection}>
            <Text style={styles.sectionTitle}>Choose an editing style:</Text>
            <View style={styles.buttonGrid}>
              {editingOptions.map((option) => (
                <TouchableOpacity
                  key={option.id}
                  style={[
                    styles.editButton,
                    loading && currentInstruction === option.title && styles.editButtonLoading
                  ]}
                  onPress={() => editImage(option.instruction, option.title)}
                  disabled={loading}
                >
                  <Ionicons 
                    name={option.icon as any} 
                    size={20} 
                    color={loading && currentInstruction === option.title ? "#666" : "#007AFF"} 
                  />
                  <Text style={[
                    styles.editButtonText,
                    loading && currentInstruction === option.title && styles.editButtonTextLoading
                  ]}>
                    {option.title}
                  </Text>
                  {loading && currentInstruction === option.title && (
                    <ActivityIndicator size="small" color="#007AFF" style={styles.buttonLoader} />
                  )}
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* Loading State */}
        {loading && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#007AFF" />
            <Text style={styles.loadingText}>Processing your image...</Text>
            <Text style={styles.loadingSubText}>This may take a few moments</Text>
          </View>
        )}

        {/* Edited Image */}
        {editedImage && (
          <View style={styles.imageContainer}>
            <Text style={styles.imageLabel}>Edited Image</Text>
            <Image 
              source={{ uri: `data:image/jpeg;base64,${editedImage}` }} 
              style={styles.image} 
              resizeMode="contain"
            />
            
            {/* Save Button */}
            <TouchableOpacity style={styles.saveButton} onPress={saveImage}>
              <Ionicons name="download" size={20} color="white" />
              <Text style={styles.saveButtonText}>Save to Gallery</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#1a1a1a",
  },
  scrollView: {
    flex: 1,
  },
  header: {
    alignItems: 'center',
    paddingVertical: 20,
    paddingHorizontal: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#999',
    textAlign: 'center',
  },
  imagePickerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2a2a2a',
    marginHorizontal: 20,
    marginVertical: 10,
    paddingVertical: 15,
    paddingHorizontal: 20,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#007AFF',
  },
  imagePickerText: {
    color: '#007AFF',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  imageContainer: {
    marginHorizontal: 20,
    marginVertical: 15,
  },
  imageLabel: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 10,
  },
  image: {
    width: '100%',
    height: 300,
    borderRadius: 12,
    backgroundColor: '#2a2a2a',
  },
  editingSection: {
    marginHorizontal: 20,
    marginVertical: 15,
  },
  sectionTitle: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 15,
  },
  buttonGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  editButton: {
    width: '48%',
    backgroundColor: '#2a2a2a',
    paddingVertical: 15,
    paddingHorizontal: 12,
    borderRadius: 12,
    marginBottom: 10,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 80,
    borderWidth: 1,
    borderColor: '#333',
  },
  editButtonLoading: {
    backgroundColor: '#1a1a1a',
    borderColor: '#666',
  },
  editButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '500',
    textAlign: 'center',
    marginTop: 5,
  },
  editButtonTextLoading: {
    color: '#666',
  },
  buttonLoader: {
    marginTop: 5,
  },
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: 30,
  },
  loadingText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '500',
    marginTop: 10,
  },
  loadingSubText: {
    color: '#999',
    fontSize: 14,
    marginTop: 5,
  },
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#007AFF',
    marginTop: 15,
    paddingVertical: 15,
    paddingHorizontal: 20,
    borderRadius: 12,
  },
  saveButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
});