import http.server
import json
import logging

from urllib.parse import urlparse, parse_qsl
from database import (get_images_metadata,
                      get_image_metadata,
                      delete_metadata,
                      save_metadata)

from utils import (save_file,
                   validate_image,
                   generate_unique_name,
                   delete_file)

logger = logging.getLogger(__name__)

class MyRequestHandler(http.server.BaseHTTPRequestHandler):

    server_version = 'ImageHosting/0.1'

    def do_GET(self):
        parsed_path = urlparse(self.path)
        logging.info(f'GET {parsed_path}')
        query_params = dict(parse_qsl(parsed_path.query))

        page = int(query_params.get('page', 1))
        page_size = int(query_params.get('page_size', 10))
        if parsed_path.path == '/get_images/':
            images = get_images_metadata(page, page_size)
            images = [
                {
                    'id': i[0],
                    'filename': i[1],
                    'original_filename': i[2],
                    'size': i[3],
                    'date': i[4].strftime('%Y-%m-%d_%H:%M:%S'),
                    'type': i[5],
                }
                for i in images
            ]
            self.send_json(images)
        elif parsed_path.path.startswith('images/'):
            filename = parsed_path.path.split('/')[2]
            try:
                data = get_image_metadata(filename)
                self.send_json(data)
            except Exception as e:
                self.send_json({'error': str(e)}, 404)
        else:
            self.send_json({'error': 'Not found'},404)


    def do_POST(self):
        parsed_path = urlparse(self.path)
        logger.info(f'POST request path = {parsed_path.path}')

        if parsed_path.path == '/upload':
            content_length = int(self.headers.get('Content-Length', 0))
            if content_length == 0:
                return self.send_json({'error': 'No file uploaded'}, 400)

            # content_type, boundary = self.headers.get('Content-Type').split('; ')
            # logger.info(f'Content type: {content_type},\n Boundary: {boundary}')
            filename = self.headers.get('X-Filename', '')
            if not filename:
                return self.send_json({'error': 'Set the filename in X-Filename header'}, 400)
            *filename, ext = filename.split('.')
            filename = '.'.join(filename)

            post_data = self.rfile.read(content_length)

            try:
                validate_image(post_data, ext)
            except Exception as e:
                return self.send_json({'error': str(e)}, 400)

            unique_name = f'{generate_unique_name(filename)}.{ext}'
            save_metadata(unique_name, f'{filename}.{ext}', content_length // 1024, ext)
            save_file(unique_name, post_data)

            return self.send_json({'result': 'success',
                                   'url': f'http://localhost/images/{unique_name}'},
                                  200)
        else:
            return self.send_json({'error': 'Not Found'}, 404)


    def do_DELETE(self):
        parsed_path = urlparse(self.path)
        logger.info(f'DELETE request, path = {parsed_path.path}')

        if self.path.startswith('/delete_images/'):
            # image_id = parsed_path.path.split('/')[2]
            filename = parsed_path.path.split('/')[2]
            # if not image_id.isdigit():
            #     self.send_json({'error': 'Invalid image ID'}, 404)
            try:
                delete_metadata(filename)
                delete_file(filename)
                self.send_json({}, 204)
                # self.send_json({'message': 'Image deleted successfully'}, 204)
            except Exception as e:
                self.send_json({'error': str(e)}, 404)
        else:
            self.send_json({'error': 'Not found'}, 404)


    def send_json(self, data: dict | list, status_code: int =200):
        logger.info(f'Sending JSON response: {data}')
        self.send_response(status_code)
        self.send_header('Content-type', 'application/json')
        self.end_headers()
        self.wfile.write(json.dumps(data).encode("utf-8"))
