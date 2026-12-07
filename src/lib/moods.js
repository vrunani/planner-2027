/** Mood ids are what gets saved. Only the label on screen changes. */
export const MOODS = [['happy', '#FFB81F'], ['calm', '#18B3A6'], ['excited', '#FF4F8B'], ['tired', '#B8A2EE'], ['sad', '#6FB1FF'], ['angry', '#FF7A45']]
export const MOOD_LABEL = { happy: 'sunny', calm: 'cozy', excited: 'sparkly', tired: 'sleepy', sad: 'rainy', angry: 'stormy' }
export const moodLabel = (id) => MOOD_LABEL[id] || id
