const API_URL = 'http://localhost:5000/api';

// sends a request with the teacher token.
export async function api(path, method = 'GET', body) {
    const headers = { Authorization: `Bearer ${localStorage.getItem('teacherToken')}` };
    const isForm = body instanceof FormData;

    // browser sets the content-type of formdata by itself
    if (body && !isForm) headers['Content-Type'] = 'application/json';

    let response;
    try {
        response = await fetch(API_URL + path, {
            method,
            headers,
            body: isForm || !body ? body : JSON.stringify(body)
        });
    } catch {
        throw new Error('Cannot reach the server. Check the connection and try again.');
    }

    const data = await response.json().catch(() => ({}));

    if (response.status === 401 || response.status === 403) {
        throw new Error('Your session has expired. Please log out and log in again.');
    }
    if (!response.ok) throw new Error(data.message || 'Request failed');

    return data;
}