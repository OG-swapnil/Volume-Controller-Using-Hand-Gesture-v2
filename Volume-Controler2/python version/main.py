import mediapipe as mp
import cv2
import numpy as np
from pydub import AudioSegment
from pydub.playback import play
import threading

# Load local audio
og_audio = AudioSegment.from_file("Interstellar-Theme.mp3")
playing = False

# Functions
def dist(p1, p2):
    return np.linalg.norm(np.array(p1) - np.array(p2))

def chng_speed(sound, speed=1.0):
    return sound._spawn(sound.raw_data, overrides={
        "frame_rate": int(sound.frame_rate * speed)
    }).set_frame_rate(sound.frame_rate)

def chng_vol(sound, db):
    return sound + db

def play_audio(sound):
    global playing
    if playing:
        return
    playing = True
    play(sound)
    playing = False

# Initialize MediaPipe Hands
mp_hands = mp.solutions.hands
mp_drawing = mp.solutions.drawing_utils
hands = mp_hands.Hands(min_detection_confidence=0.7, min_tracking_confidence=0.7, max_num_hands=2)

cap = cv2.VideoCapture("http://192.168.0.6:8080/video")

while cap.isOpened():
    ret, frame = cap.read()
    if not ret:
        break

    frame = cv2.flip(frame, 1)
    rgb_frame = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
    results = hands.process(rgb_frame)
    h, w, _ = frame.shape
    hand_data = []

    if results.multi_hand_landmarks:
        for hand_landmarks in results.multi_hand_landmarks:
            landmarks = [(int(lm.x * w), int(lm.y * h)) for lm in hand_landmarks.landmark]
            hand_data.append(landmarks)
            mp_drawing.draw_landmarks(frame, hand_landmarks, mp_hands.HAND_CONNECTIONS)

    # ✅ Now outside the for-loop
    if len(hand_data) == 2:
        left_hand = hand_data[0]
        right_hand = hand_data[1]

        speed_dist = dist(left_hand[4], left_hand[8])
        speed = np.interp(speed_dist, [20, 200], [0.5, 2.0])  # fixed: upper bound should be 2.0

        vol_dist = dist(right_hand[4], right_hand[8])
        vol_db = np.interp(vol_dist, [20, 200], [-30, 6])

        modified_audio = chng_speed(og_audio, speed)
        modified_audio = chng_vol(modified_audio, vol_db)

        cv2.putText(frame, f"Speed: {speed:.2f}x", (30, 40), cv2.FONT_HERSHEY_SIMPLEX, 1, (255, 255, 255), 2)
        cv2.putText(frame, f"Volume: {int(vol_db)} dB", (30, 80), cv2.FONT_HERSHEY_SIMPLEX, 1, (0, 255, 0), 2)

        # To avoid overlapping playbacks, play only when not already playing
        if not playing:
            threading.Thread(target=play_audio, args=(modified_audio[:5000],)).start()

    cv2.imshow("Gesture Audio Control", frame)
    if cv2.waitKey(1) & 0xFF == 27:
        break

cap.release()
cv2.destroyAllWindows()
