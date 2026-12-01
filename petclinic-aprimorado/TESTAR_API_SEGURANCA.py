import getpass
import json
import unittest
import urllib.request
import urllib.parse
import urllib.error
import http.cookiejar

BASE = 'http://localhost:9966/petclinic/api/'
PASSWORDS = {}

class Client:
    def __init__(self):
        self.jar = http.cookiejar.CookieJar()
        self.opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(self.jar))
    def request(self, path, method='GET', payload=None, csrf=True, form=False):
        headers = {'Accept':'application/json'}
        data = None
        if payload is not None:
            headers['Content-Type'] = 'application/x-www-form-urlencoded' if form else 'application/json'
            data = (urllib.parse.urlencode(payload) if form else json.dumps(payload)).encode()
        if csrf:
            token = next((cookie.value for cookie in self.jar if cookie.name == 'XSRF-TOKEN'), None)
            if token: headers['X-XSRF-TOKEN'] = urllib.parse.unquote(token)
        try:
            with self.opener.open(urllib.request.Request(BASE+path, data=data, headers=headers, method=method), timeout=15) as response:
                return response.status, response.read()
        except urllib.error.HTTPError as error:
            return error.code, error.read()
    def login(self, name, password):
        self.request('auth/csrf')
        status, _ = self.request('auth/login', 'POST', {'username': name, 'password': password}, form=True)
        if status == 204: self.request('auth/csrf')
        return status

class SecurityRegression(unittest.TestCase):
    def test_anonymous_cannot_read_owners(self):
        self.assertEqual(Client().request('owners')[0], 401)
    def test_invalid_password(self):
        self.assertEqual(Client().login('admin', 'not-the-test-password'), 401)
    def test_login_requires_csrf(self):
        self.assertEqual(Client().request('auth/login','POST',{'username':'admin','password':PASSWORDS['admin']},csrf=False,form=True)[0],403)
    def test_admin_session_logout(self):
        client=Client()
        self.assertEqual(client.login('admin', PASSWORDS['admin']), 204)
        status, body=client.request('auth/me')
        self.assertEqual(status,200)
        self.assertTrue(json.loads(body)['admin'])
        self.assertEqual(client.request('owners')[0],200)
        self.assertEqual(client.request('auth/logout','POST',{})[0],204)
        self.assertEqual(client.request('owners')[0],401)
    def test_staff_cannot_delete(self):
        client=Client()
        self.assertEqual(client.login('staff',PASSWORDS['staff']),204)
        status,body=client.request('auth/me')
        self.assertEqual(status,200)
        self.assertFalse(json.loads(body)['admin'])
        self.assertEqual(client.request('owners')[0],200)
        self.assertEqual(client.request('vets/2147483647','DELETE')[0],403)
    def test_invalid_owner_phone(self):
        client=Client()
        self.assertEqual(client.login('admin',PASSWORDS['admin']),204)
        self.assertEqual(client.request('owners','POST',{'firstName':'QA','lastName':'Test','address':'Test Street','city':'Test City','telephone':'abc'})[0],400)

if __name__=='__main__':
    print('Execute apenas no ambiente de testes H2, com API ativa.')
    PASSWORDS['admin']=getpass.getpass('Senha admin: ')
    PASSWORDS['staff']=getpass.getpass('Senha staff: ')
    unittest.main(verbosity=2)
