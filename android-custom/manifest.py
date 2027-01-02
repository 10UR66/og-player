# indirme hizmetini ve izinlerini manifeste ekler
import sys
m = sys.argv[1]
x = open(m).read()
if "DlService" not in x:
    x = x.replace("    </application>", '        <service android:name=".MainActivity$DlService" android:exported="false" android:foregroundServiceType="dataSync" />\n' + "    </application>")
    i = x.index("<uses-permission")
    x = x[:i] + '<uses-permission android:name="android.permission.FOREGROUND_SERVICE" />\n    <uses-permission android:name="android.permission.FOREGROUND_SERVICE_DATA_SYNC" />\n    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />\n' + "    " + x[i:]
    open(m, "w").write(x)
