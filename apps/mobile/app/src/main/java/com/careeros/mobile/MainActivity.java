package com.careeros.mobile;

import android.app.Activity;
import android.graphics.Color;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.text.InputType;
import android.view.Gravity;
import android.view.View;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** A read-only Career Twin companion. Career planning and credentials remain desktop-owned. */
public final class MainActivity extends Activity {
  private static final int SURFACE = Color.rgb(9, 17, 31);
  private static final int CARD = Color.rgb(16, 32, 54);
  private static final int TEXT = Color.rgb(239, 247, 255);
  private static final int MUTED = Color.rgb(171, 192, 215);
  private static final int ACCENT = Color.rgb(115, 229, 177);

  private final ExecutorService network = Executors.newSingleThreadExecutor();
  private final Handler main = new Handler(Looper.getMainLooper());
  private EditText endpointInput;
  private EditText codeInput;
  private EditText fingerprintInput;
  private TextView status;
  private LinearLayout snapshotCard;
  private Button pairButton;
  private Button refreshButton;
  private Button disconnectButton;
  private CompanionClient.Pairing pairing;

  private TextView text(String value, int size, int color) {
    TextView view = new TextView(this);
    view.setText(value);
    view.setTextSize(size);
    view.setTextColor(color);
    view.setLineSpacing(3, 1f);
    return view;
  }

  private TextView label(String value) {
    TextView view = text(value.toUpperCase(), 11, Color.rgb(139, 174, 192));
    view.setLetterSpacing(.08f);
    view.setPadding(0, 14, 0, 5);
    return view;
  }

  private EditText field(String hint, int inputType) {
    EditText input = new EditText(this);
    input.setHint(hint);
    input.setHintTextColor(Color.rgb(119, 146, 174));
    input.setTextColor(TEXT);
    input.setTextSize(14);
    input.setSingleLine(false);
    input.setInputType(inputType);
    input.setPadding(22, 15, 22, 15);
    input.setBackgroundColor(Color.rgb(13, 29, 48));
    return input;
  }

  private Button action(String title) {
    Button button = new Button(this);
    button.setText(title);
    button.setTextColor(Color.rgb(7, 31, 22));
    button.setTextSize(13);
    button.setAllCaps(false);
    button.setBackgroundColor(ACCENT);
    button.setPadding(16, 11, 16, 11);
    return button;
  }

  private LinearLayout card() {
    LinearLayout view = new LinearLayout(this);
    view.setOrientation(LinearLayout.VERTICAL);
    view.setPadding(28, 24, 28, 24);
    view.setBackgroundColor(CARD);
    return view;
  }

  @Override public void onCreate(Bundle state) {
    super.onCreate(state);
    getWindow().setStatusBarColor(SURFACE);
    getWindow().setNavigationBarColor(SURFACE);

    ScrollView scroll = new ScrollView(this);
    scroll.setFillViewport(true);
    LinearLayout root = new LinearLayout(this);
    root.setOrientation(LinearLayout.VERTICAL);
    root.setPadding(38, 44, 38, 48);
    root.setBackgroundColor(SURFACE);
    scroll.addView(root);

    TextView brand = text("CareerOS", 31, ACCENT);
    brand.setTypeface(null, 1);
    root.addView(brand);
    TextView subtitle = text("Mobile Companion", 15, MUTED);
    subtitle.setPadding(0, 4, 0, 24);
    root.addView(subtitle);

    LinearLayout pairingCard = card();
    pairingCard.addView(label("Private desktop pairing"));
    TextView explanation = text("Pair this phone with the desktop app to see your live Career Twin. Both devices must use the same trusted Wi-Fi network.", 14, TEXT);
    explanation.setPadding(0, 0, 0, 12);
    pairingCard.addView(explanation);
    pairingCard.addView(label("Desktop URL"));
    endpointInput = field("https://192.168.1.10:9777", InputType.TYPE_TEXT_VARIATION_URI);
    pairingCard.addView(endpointInput, new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT));
    pairingCard.addView(label("Pairing code"));
    codeInput = field("ABCD-EFGH", InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_CHARACTERS);
    pairingCard.addView(codeInput, new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT));
    pairingCard.addView(label("Certificate fingerprint"));
    fingerprintInput = field("SHA-256 fingerprint from desktop", InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_CHARACTERS);
    pairingCard.addView(fingerprintInput, new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT));

    pairButton = action("Pair and sync Career Twin");
    LinearLayout.LayoutParams actionParams = new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT);
    actionParams.topMargin = 18;
    pairingCard.addView(pairButton, actionParams);
    refreshButton = action("Refresh from desktop");
    refreshButton.setVisibility(View.GONE);
    pairingCard.addView(refreshButton, new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT));
    disconnectButton = action("Remove this pairing");
    disconnectButton.setTextColor(MUTED);
    disconnectButton.setBackgroundColor(Color.rgb(28, 53, 76));
    disconnectButton.setVisibility(View.GONE);
    pairingCard.addView(disconnectButton, new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT));
    status = text("Not paired. Open CareerOS on your desktop, choose “Pair a mobile companion,” then enter the three values shown there.", 12, MUTED);
    status.setPadding(0, 15, 0, 0);
    pairingCard.addView(status);
    root.addView(pairingCard);

    snapshotCard = card();
    LinearLayout.LayoutParams snapshotParams = new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT);
    snapshotParams.topMargin = 20;
    root.addView(snapshotCard, snapshotParams);
    showEmptySnapshot();

    pairButton.setOnClickListener((view) -> pair());
    refreshButton.setOnClickListener((view) -> refresh());
    disconnectButton.setOnClickListener((view) -> disconnect());
    restorePairing();
    setContentView(scroll);
  }

  private void restorePairing() {
    pairing = CompanionClient.load(this);
    if (pairing == null) return;
    endpointInput.setText(pairing.endpoint);
    fingerprintInput.setText(pairing.fingerprint);
    codeInput.setVisibility(View.GONE);
    pairButton.setVisibility(View.GONE);
    refreshButton.setVisibility(View.VISIBLE);
    disconnectButton.setVisibility(View.VISIBLE);
    status.setText("Paired to this desktop. Refresh to retrieve the newest read-only Career Twin.");
    refresh();
  }

  private void pair() {
    setBusy(true, "Verifying the desktop certificate and pairing this phone…");
    String endpoint = endpointInput.getText().toString();
    String code = codeInput.getText().toString();
    String fingerprint = fingerprintInput.getText().toString();
    network.execute(() -> {
      try {
        CompanionClient.PairingResult result = CompanionClient.pair(this, endpoint, code, fingerprint);
        main.post(() -> {
          pairing = result.pairing;
          endpointInput.setText(pairing.endpoint);
          fingerprintInput.setText(pairing.fingerprint);
          codeInput.setVisibility(View.GONE);
          pairButton.setVisibility(View.GONE);
          refreshButton.setVisibility(View.VISIBLE);
          disconnectButton.setVisibility(View.VISIBLE);
          status.setText("Paired over certificate-pinned HTTPS. Only the read-only Career Twin is available on this phone.");
          showSnapshot(result.snapshot);
          setBusy(false, null);
        });
      } catch (Exception error) { main.post(() -> setBusy(false, error.getMessage())); }
    });
  }

  private void refresh() {
    if (pairing == null) return;
    setBusy(true, "Refreshing your Career Twin from the paired desktop…");
    network.execute(() -> {
      try {
        JSONObject snapshot = CompanionClient.refresh(pairing);
        main.post(() -> { showSnapshot(snapshot); setBusy(false, "Career Twin refreshed."); });
      } catch (Exception error) { main.post(() -> setBusy(false, error.getMessage())); }
    });
  }

  private void disconnect() {
    CompanionClient.disconnect(this);
    pairing = null;
    codeInput.setText("");
    codeInput.setVisibility(View.VISIBLE);
    pairButton.setVisibility(View.VISIBLE);
    refreshButton.setVisibility(View.GONE);
    disconnectButton.setVisibility(View.GONE);
    status.setText("This phone is no longer paired. You can pair again with a new desktop code.");
    showEmptySnapshot();
  }

  private void setBusy(boolean busy, String message) {
    pairButton.setEnabled(!busy);
    refreshButton.setEnabled(!busy);
    disconnectButton.setEnabled(!busy);
    if (message != null) status.setText(message);
  }

  private void showEmptySnapshot() {
    snapshotCard.removeAllViews();
    snapshotCard.addView(label("Career Twin"));
    snapshotCard.addView(text("Your paired desktop will send your next step, evidence-backed skills, and roadmap progress here.", 15, TEXT));
    TextView privacy = text("No desktop credentials, evidence files, or automatic posting controls are copied to this phone.", 12, MUTED);
    privacy.setPadding(0, 12, 0, 0);
    snapshotCard.addView(privacy);
  }

  private void showSnapshot(JSONObject snapshot) {
    snapshotCard.removeAllViews();
    snapshotCard.addView(label("Live Career Twin"));
    TextView score = text(snapshot.optInt("careerScore", 0) + "% career readiness", 28, ACCENT);
    score.setTypeface(null, 1);
    snapshotCard.addView(score);
    JSONObject mentor = snapshot.optJSONObject("mentor");
    if (mentor != null) {
      snapshotCard.addView(label("Recommended next step"));
      snapshotCard.addView(text(mentor.optString("headline", "Choose your next step"), 18, TEXT));
      TextView reason = text(mentor.optString("explanation", "Your desktop is preparing guidance."), 13, MUTED);
      reason.setPadding(0, 5, 0, 0);
      snapshotCard.addView(reason);
    }
    JSONArray skills = snapshot.optJSONArray("skills");
    if (skills != null && skills.length() > 0) {
      snapshotCard.addView(label("Evidence-backed skills"));
      int maximum = Math.min(skills.length(), 5);
      for (int index = 0; index < maximum; index += 1) {
        JSONObject skill = skills.optJSONObject(index);
        if (skill == null) continue;
        TextView line = text(skill.optString("name", "Skill") + "  ·  " + skill.optInt("score", 0) + "%  ·  " + skill.optString("level", "Exploring"), 13, TEXT);
        line.setPadding(0, 4, 0, 4);
        snapshotCard.addView(line);
      }
    }
    JSONArray roadmap = snapshot.optJSONArray("roadmap");
    if (roadmap != null && roadmap.length() > 0) {
      snapshotCard.addView(label("Roadmap progress"));
      int maximum = Math.min(roadmap.length(), 4);
      for (int index = 0; index < maximum; index += 1) {
        JSONObject item = roadmap.optJSONObject(index);
        if (item == null) continue;
        String marker = "complete".equals(item.optString("status")) ? "✓" : "○";
        TextView line = text(marker + "  " + item.optString("title", "Roadmap step"), 13, TEXT);
        line.setPadding(0, 4, 0, 4);
        snapshotCard.addView(line);
      }
    }
    TextView refreshed = text("Last synced: " + snapshot.optString("generatedAt", "just now"), 11, MUTED);
    refreshed.setPadding(0, 15, 0, 0);
    snapshotCard.addView(refreshed);
  }

  @Override protected void onDestroy() {
    network.shutdownNow();
    super.onDestroy();
  }
}
