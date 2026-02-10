import http.server
import logging
import socketserver

class MyRequestHandler(http.server.BaseHTTPRequestHandler):

    def _set_response(self, status_code=200):
        self.send_response(status_code)
        self.send_header('Content-type', 'text/html')
        self.end_headers()

    def do_GET(self):
        logging.info(f'GET {self.path}')
        self.send_header('Content-type', 'text/html')
        self.wfile.write('Hello Andrey'.encode())
        # logging.info('GET request. \nPath: %s\nHeaders:\n%s\n', str(self.path), str(self.headers))
        # self._set_response()
        # response_message = f'<html><body><h1>GET Request received for: {self.path}</h1></body></html>'
        # self.wfile.write(response_message.encode("utf-8"))

    # def do_POST(self):
    #     content_length = int(self.headers['Content-Length'])
    #     post_data = self.rfile.read(content_length)
    #     logging.info('POST request. \nPath: %s\nHeaders:\n%s\nBody:\n%s\n',
    #                  str(self.path), str(self.headers), post_data.decode('utf-8'))
    #     self._set_response(200)
    #     response_message = f'<html><body><h1>POST Request received.</h1><p>Body: {post_data.decode('utf-8')}</p></body></html>'
    #     self.wfile.write(response_message.encode("utf-8"))

def run_server():
    logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
    server_address = ('0.0.0.0', 8000)

    httpd = http.server.HTTPServer(server_address, MyRequestHandler)

    logging.info(f'Starting httpd server on port {server_address}...\n')
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        pass
    httpd.server_close()
    logging.info('Stopping httpd server.\n')

if __name__ == '__main__':
    run_server()