const fs = require('node:fs');
const path = require('node:path');

const ideaDir = '.idea';
const sonarConfigPath = path.join(ideaDir, 'sonarlint.xml');
const inspectionConfigPath = path.join(ideaDir, 'inspectionProfiles', 'Project_Default.xml');

// Гарантируем существование директорий
fs.mkdirSync(path.dirname(sonarConfigPath), { recursive: true });
fs.mkdirSync(path.dirname(inspectionConfigPath), { recursive: true });

// 1. Отключение ложных правил SonarQube для Angular-шаблонов
const sonarXml = `<project version="4">
  <component name="SonarLintProjectSettings">
    <option name="additionalProperties">
      <map>
        <entry key="sonar.issue.ignore.multicriteria" value="e1,e2" />
        <entry key="sonar.issue.ignore.multicriteria.e1.ruleKey" value="Web:InputWithoutLabelCheck" />
        <entry key="sonar.issue.ignore.multicriteria.e1.resourceKey" value="**/*.html" />
        <entry key="sonar.issue.ignore.multicriteria.e2.ruleKey" value="Web:S6819" />
        <entry key="sonar.issue.ignore.multicriteria.e2.resourceKey" value="**/*.html" />
      </map>
    </option>
  </component>
</project>
`;

// 2. Отключение ложного предупреждения JSON $schema в project.json
const inspectionXml = `<component name="InspectionProjectProfileManager">
  <profile version="1.0">
    <option name="myName" value="Project Default" />
    <inspection_tool class="JsonSchemaRefReference" enabled="false" level="WARNING" enabled_by_default="false" />
  </profile>
</component>
`;

fs.writeFileSync(sonarConfigPath, sonarXml, 'utf8');
fs.writeFileSync(inspectionConfigPath, inspectionXml, 'utf8');
