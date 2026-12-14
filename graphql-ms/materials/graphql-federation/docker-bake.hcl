# Build des 4 images de la démo avec un seul Dockerfile
#   docker buildx bake --load        (tout)
#   docker buildx bake users --load  (un seul service)
#   docker buildx bake --print       (affiche la config résolue)

variable "NODE_VERSION" {
  default = "24.13.1"
}

variable "TAG" {
  default = "latest"
}

group "default" {
  targets = ["users", "products", "reviews", "gateway"]
}

# Base commune : même Dockerfile, même version de Node
target "_node" {
  # cwd:// : chemin relatif au dossier courant, pas au contexte du service
  dockerfile = "cwd://Dockerfile"
  args = {
    NODE_VERSION = NODE_VERSION
  }
}

# Une cible par service, générée par la matrice
target "service" {
  name     = svc.name
  inherits = ["_node"]
  matrix = {
    svc = [
      { name = "users", context = "subgraphs/users", port = "4001" },
      { name = "products", context = "subgraphs/products", port = "4002" },
      { name = "reviews", context = "subgraphs/reviews", port = "4003" },
      { name = "gateway", context = "gateway", port = "4000" },
    ]
  }
  context = svc.context
  args = {
    PORT = svc.port
  }
  tags = ["graphql-federation/${svc.name}:${TAG}"]
}
