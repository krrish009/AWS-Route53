import Box from "@cloudscape-design/components/box";
import Container from "@cloudscape-design/components/container";
import ContentLayout from "@cloudscape-design/components/content-layout";
import Header from "@cloudscape-design/components/header";

export default function HostedZones() {
  return (
    <ContentLayout header={<Header variant="h1">Hosted zones</Header>}>
      <Container header={<Header variant="h2">Hosted zones</Header>}>
        <Box textAlign="center" padding="l" color="text-body-secondary">Hosted zone management will be available after the API integration milestone.</Box>
      </Container>
    </ContentLayout>
  );
}
