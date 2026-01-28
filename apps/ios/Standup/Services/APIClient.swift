import Foundation

enum APIError: Error {
    case invalidURL
    case networkError(Error)
    case decodingError(Error)
    case httpError(Int)
}

actor APIClient {
    static let shared = APIClient()

    // Change this to your local IP when testing on device
    private let baseURL = "http://localhost:3000/v1"

    private let decoder: JSONDecoder = {
        let decoder = JSONDecoder()
        return decoder
    }()

    func fetchFeed(cursor: String? = nil, limit: Int = 20) async throws -> FeedResponse {
        var urlString = "\(baseURL)/feed?limit=\(limit)"
        if let cursor = cursor {
            urlString += "&cursor=\(cursor)"
        }

        guard let url = URL(string: urlString) else {
            throw APIError.invalidURL
        }

        let (data, response) = try await URLSession.shared.data(from: url)

        guard let httpResponse = response as? HTTPURLResponse else {
            throw APIError.networkError(URLError(.badServerResponse))
        }

        guard httpResponse.statusCode == 200 else {
            throw APIError.httpError(httpResponse.statusCode)
        }

        do {
            return try decoder.decode(FeedResponse.self, from: data)
        } catch {
            throw APIError.decodingError(error)
        }
    }

    func fetchStory(id: String) async throws -> Story {
        guard let url = URL(string: "\(baseURL)/stories/\(id)") else {
            throw APIError.invalidURL
        }

        let (data, response) = try await URLSession.shared.data(from: url)

        guard let httpResponse = response as? HTTPURLResponse else {
            throw APIError.networkError(URLError(.badServerResponse))
        }

        guard httpResponse.statusCode == 200 else {
            throw APIError.httpError(httpResponse.statusCode)
        }

        do {
            return try decoder.decode(Story.self, from: data)
        } catch {
            throw APIError.decodingError(error)
        }
    }
}
