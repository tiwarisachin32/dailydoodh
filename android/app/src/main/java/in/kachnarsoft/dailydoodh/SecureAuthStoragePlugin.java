package in.kachnarsoft.dailydoodh;

import android.content.Context;
import android.content.SharedPreferences;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.nio.charset.StandardCharsets;
import java.security.KeyStore;

import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

/**
 * Hardware-backed Android Keystore storage plugin for the DailyDoodh refresh credential.
 * Encrypts the opaque refresh token with an AES-256-GCM key stored exclusively inside
 * AndroidKeyStore and writes only the IV + ciphertext into MODE_PRIVATE SharedPreferences.
 * Never stores plaintext credentials and never logs sensitive values.
 */
@CapacitorPlugin(name = "SecureAuthStorage")
public class SecureAuthStoragePlugin extends Plugin {
    private static final String ANDROID_KEYSTORE = "AndroidKeyStore";
    private static final String KEY_ALIAS = "dailydoodh_refresh_token_key_v1";
    private static final String PREFS_NAME = "dd_native_auth_keystore";
    private static final String PREF_CIPHERTEXT = "rt_ct";
    private static final String PREF_IV = "rt_iv";
    private static final String TRANSFORMATION = "AES/GCM/NoPadding";
    private static final int GCM_TAG_LENGTH_BITS = 128;

    private SecretKey getOrCreateSecretKey() throws Exception {
        KeyStore keyStore = KeyStore.getInstance(ANDROID_KEYSTORE);
        keyStore.load(null);

        if (keyStore.containsAlias(KEY_ALIAS)) {
            KeyStore.Entry entry = keyStore.getEntry(KEY_ALIAS, null);
            if (entry instanceof KeyStore.SecretKeyEntry) {
                return ((KeyStore.SecretKeyEntry) entry).getSecretKey();
            }
        }

        KeyGenerator keyGenerator = KeyGenerator.getInstance(
                KeyProperties.KEY_ALGORITHM_AES,
                ANDROID_KEYSTORE
        );
        KeyGenParameterSpec spec = new KeyGenParameterSpec.Builder(
                KEY_ALIAS,
                KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT
        )
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .setKeySize(256)
                .setRandomizedEncryptionRequired(true)
                .build();
        keyGenerator.init(spec);
        return keyGenerator.generateKey();
    }

    private SharedPreferences getPrefs() {
        return getContext().getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
    }

    private void wipeStoredCiphertext() {
        getPrefs().edit()
                .remove(PREF_CIPHERTEXT)
                .remove(PREF_IV)
                .commit();
    }

    @PluginMethod
    public void setRefreshToken(PluginCall call) {
        String value = call.getString("value");
        if (value == null || value.trim().isEmpty()) {
            call.reject("Refresh token value is required.");
            return;
        }

        try {
            SecretKey key = getOrCreateSecretKey();
            Cipher cipher = Cipher.getInstance(TRANSFORMATION);
            cipher.init(Cipher.ENCRYPT_MODE, key);
            byte[] iv = cipher.getIV();
            byte[] encrypted = cipher.doFinal(value.getBytes(StandardCharsets.UTF_8));

            boolean saved = getPrefs().edit()
                    .putString(PREF_IV, Base64.encodeToString(iv, Base64.NO_WRAP))
                    .putString(PREF_CIPHERTEXT, Base64.encodeToString(encrypted, Base64.NO_WRAP))
                    .commit();

            if (!saved) {
                call.reject("Unable to persist encrypted credential.");
                return;
            }
            call.resolve();
        } catch (Exception e) {
            call.reject("Unable to encrypt credential with Android Keystore.");
        }
    }

    @PluginMethod
    public void getRefreshToken(PluginCall call) {
        SharedPreferences prefs = getPrefs();
        String ivB64 = prefs.getString(PREF_IV, null);
        String ctB64 = prefs.getString(PREF_CIPHERTEXT, null);

        JSObject ret = new JSObject();
        if (ivB64 == null || ctB64 == null) {
            ret.put("value", JSObject.NULL);
            call.resolve(ret);
            return;
        }

        try {
            SecretKey key = getOrCreateSecretKey();
            byte[] iv = Base64.decode(ivB64, Base64.NO_WRAP);
            byte[] ciphertext = Base64.decode(ctB64, Base64.NO_WRAP);

            Cipher cipher = Cipher.getInstance(TRANSFORMATION);
            GCMParameterSpec spec = new GCMParameterSpec(GCM_TAG_LENGTH_BITS, iv);
            cipher.init(Cipher.DECRYPT_MODE, key, spec);
            byte[] plaintext = cipher.doFinal(ciphertext);

            ret.put("value", new String(plaintext, StandardCharsets.UTF_8));
            call.resolve(ret);
        } catch (Exception e) {
            // Key rotation, lock-screen change, or corrupted ciphertext invalidates stored token.
            wipeStoredCiphertext();
            ret.put("value", JSObject.NULL);
            call.resolve(ret);
        }
    }

    @PluginMethod
    public void clearRefreshToken(PluginCall call) {
        try {
            wipeStoredCiphertext();
            call.resolve();
        } catch (Exception e) {
            call.reject("Unable to clear stored credential.");
        }
    }
}
