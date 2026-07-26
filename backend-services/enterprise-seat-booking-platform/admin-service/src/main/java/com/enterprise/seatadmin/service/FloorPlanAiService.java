package com.enterprise.seatadmin.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.multipart.MultipartFile;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.Base64;

@Service
public class FloorPlanAiService {
    private final ObjectMapper json = new ObjectMapper().findAndRegisterModules();
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(20)).build();
    private final String apiKey;
    private final String model;

    public FloorPlanAiService(@Value("${openai.api-key:${OPENAI_API_KEY:}}") String apiKey,
            @Value("${openai.floor-plan-model:${OPENAI_FLOORPLAN_MODEL:gpt-5.6}}") String model) {
        this.apiKey = apiKey;
        this.model = model;
    }

    public String analyze(MultipartFile image, String zoneName, String notes) {
        if (apiKey == null || apiKey.isBlank()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "AI floor-plan analysis is not configured. Set OPENAI_API_KEY on the admin service.");
        }
        try {
            String mediaType = image.getContentType() == null ? "image/png" : image.getContentType();
            String dataUrl = "data:" + mediaType + ";base64," + Base64.getEncoder().encodeToString(image.getBytes());
            String instruction = """
                    Analyze only the visibly highlighted zone in this 2D office floor plan.
                    Return a normalized 0..1 geometry draft. Detect every desk pod carefully, including
                    non-uniform row counts and single-sided pods. Detect rooms, discussion/collaboration
                    areas, server/storage rooms, planters, columns and entrances. Do not invent seat codes.
                    Each pod must contain id, label, position [x,y], size [width,height], orientation
                    (horizontal|vertical), rows, seatSides, seatStart and confidence. Features contain id,
                    type, label, position, size and confidence. Add summary and warnings.
                    Zone name: %s. Admin notes: %s
                    """.formatted(zoneName, notes == null ? "" : notes);

            var schema = json.readTree("""
                    {"type":"object","additionalProperties":false,"required":["schemaVersion","id","name","boundary","entrances","features","pods","summary","warnings"],"properties":{
                      "schemaVersion":{"type":"integer"},"id":{"type":"string"},"name":{"type":"string"},
                      "boundary":{"type":"object","additionalProperties":false,"required":["type","points"],"properties":{"type":{"type":"string"},"points":{"type":"array","items":{"type":"array","items":{"type":"number"}}}}},
                      "entrances":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["id","edge","position"],"properties":{"id":{"type":"string"},"edge":{"type":"string"},"position":{"type":"number"}}}},
                      "features":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["id","type","label","position","size","confidence"],"properties":{"id":{"type":"string"},"type":{"type":"string"},"label":{"type":"string"},"position":{"type":"array","items":{"type":"number"}},"size":{"type":"array","items":{"type":"number"}},"confidence":{"type":"number"}}}},
                      "pods":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["id","label","position","size","orientation","rows","seatSides","seatStart","confidence"],"properties":{"id":{"type":"string"},"label":{"type":"string"},"position":{"type":"array","items":{"type":"number"}},"size":{"type":"array","items":{"type":"number"}},"orientation":{"type":"string","enum":["horizontal","vertical"]},"rows":{"type":"integer"},"seatSides":{"type":"array","items":{"type":"string","enum":["left","right","top","bottom"]}},"seatStart":{"type":"integer"},"confidence":{"type":"number"}}}},
                      "summary":{"type":"object","additionalProperties":false,"required":["pods","seatPositions","features"],"properties":{"pods":{"type":"integer"},"seatPositions":{"type":"integer"},"features":{"type":"integer"}}},
                      "warnings":{"type":"array","items":{"type":"string"}}
                    }}
                    """);
            var body = json.createObjectNode();
            body.put("model", model);
            body.putObject("reasoning").put("effort", "low");
            var inputs = body.putArray("input");
            var message = inputs.addObject().put("role", "user");
            var content = message.putArray("content");
            content.addObject().put("type", "input_text").put("text", instruction);
            content.addObject().put("type", "input_image").put("image_url", dataUrl).put("detail", "original");
            var format = body.putObject("text").putObject("format");
            format.put("type", "json_schema").put("name", "floor_plan_zone_geometry").put("strict", true);
            format.set("schema", schema);

            HttpRequest request = HttpRequest.newBuilder(URI.create("https://api.openai.com/v1/responses"))
                    .timeout(Duration.ofMinutes(3))
                    .header("Authorization", "Bearer " + apiKey)
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(json.writeValueAsString(body))).build();
            HttpResponse<String> response = http.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() / 100 != 2) {
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "AI analysis failed: " + response.body());
            }
            JsonNode result = json.readTree(response.body());
            for (JsonNode output : result.path("output")) {
                for (JsonNode item : output.path("content")) {
                    if (item.hasNonNull("text")) {
                        JsonNode geometry = json.readTree(item.get("text").asText());
                        validate(geometry);
                        return json.writeValueAsString(geometry);
                    }
                }
            }
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "AI analysis returned no geometry.");
        } catch (ResponseStatusException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Unable to analyze floor plan: " + ex.getMessage(), ex);
        }
    }

    private void validate(JsonNode value) {
        if (!value.isObject() || !value.path("pods").isArray() || !value.path("features").isArray()
                || !value.path("boundary").isObject()) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "AI returned invalid zone geometry.");
        }
    }
}
