# 測試伺服器：python3 tools/serve.py [埠]（預設 8778）
# 倉庫根目錄當網站；/oracle-land-assets/、/oracle-land-az/ 對到旁邊的第二、第三個倉庫資料夾（跟正式網站的相對位置一樣）
import http.server, os, sys
R = os.path.abspath(os.path.join(os.path.dirname(__file__), '..')); P = os.path.dirname(R)
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=R, **k)
    def translate_path(self, path):
        self.directory = P if path.startswith(('/oracle-land-assets/', '/oracle-land-az/')) else R
        return super().translate_path(path)
    def log_message(self, *a): pass
if __name__ == '__main__': http.server.ThreadingHTTPServer(('', int(sys.argv[1]) if len(sys.argv) > 1 else 8778), H).serve_forever()
