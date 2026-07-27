package com.careeros.mobile;

import android.app.Activity;
import android.os.Bundle;
import android.graphics.Color;
import android.view.Gravity;
import android.widget.LinearLayout;
import android.widget.TextView;

/** Mobile Companion deliberately displays a synced Career Twin snapshot; planning and credentials remain desktop-owned. */
public final class MainActivity extends Activity {
  private TextView line(String text, int size, int color) { TextView view = new TextView(this); view.setText(text); view.setTextSize(size); view.setTextColor(color); view.setPadding(0, 12, 0, 12); return view; }
  @Override public void onCreate(Bundle state) { super.onCreate(state); LinearLayout root = new LinearLayout(this); root.setOrientation(LinearLayout.VERTICAL); root.setGravity(Gravity.CENTER_VERTICAL); root.setPadding(48, 48, 48, 48); root.setBackgroundColor(Color.rgb(9,17,31)); root.addView(line("CareerOS", 30, Color.rgb(115,229,177))); root.addView(line("Mobile Companion", 15, Color.rgb(160,180,205))); root.addView(line("Your Career Twin will appear here after secure desktop pairing.", 18, Color.WHITE)); root.addView(line("Next step, progress, and approval requests stay visible without duplicating your career data.", 14, Color.rgb(180,198,218))); setContentView(root); }
}
