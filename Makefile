NS = im-web-portal
VERSION ?= 0.0.1

REPO = im-web-portal
NAME = im-web-portal
INSTANCE = default
PORTS = -p 8080:8080 -p 9229:9229

build:
	docker build -t $(NS)/$(REPO):$(VERSION) -f Dockerfile .

run:
	docker run --rm --name $(NAME)-$(INSTANCE) $(PORTS) $(NS)/$(REPO):$(VERSION)


ssh: 
	docker exec -it $(NAME)-$(INSTANCE) /bin/sh

stop:
	docker stop $(NAME)-$(INSTANCE)

default: build